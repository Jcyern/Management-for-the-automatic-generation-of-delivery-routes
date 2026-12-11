import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Reprogramacion } from '../../../domain/Reprogramacion.js';
import { PrismaReprogramacionRepository } from './PrismaReprogramacionRepository.js';

const prisma = vi.hoisted(() => ({
  reprogramar: {
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  pedido: {
    findFirst: vi.fn(),
    updateMany: vi.fn(),
  },
  parada: {
    findFirst: vi.fn(),
    update: vi.fn(),
  },
  $transaction: vi.fn(),
}));

const fechaSolicitada = new Date('2026-11-30T10:00:00Z');
const fechaResultado = new Date('2026-11-30T12:00:00Z');
const fechaReprogramada = new Date('2026-12-15T09:00:00Z');

const fila = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  idCoordinador: 2,
  idRepartidor: 3,
  idPedido: 4,
  idParada: 10,
  fechaSolicitada,
  fechaResultado: null,
  fechaReprogramada: null,
  resultado: null,
  ...overrides,
});

const filaDetalle = (overrides: Record<string, unknown> = {}) => ({
  ...fila(overrides),
  pedido: {
    id: 4,
    destinatario: 'Ana Pérez',
    direccion: 'Calle 23 #10',
    estado: 'Pendiente',
    fechaPrevista: new Date('2026-12-07T12:00:00Z'),
    idRuta: 7,
    idParada: 10,
    idCentro: 1,
    idCoordinador: 2,
    centro: { id: 1, nombre: 'Centro Habana' },
  },
  repartidor: { idUser: 3, nombre: 'Luis Gómez' },
  coordinador: { idUser: 2, nombre: 'Carla Díaz' },
});

function buildReprogramacion(
  overrides: Partial<Parameters<typeof Reprogramacion.rehidratar>[0]> = {},
): Reprogramacion {
  return Reprogramacion.rehidratar({
    id: 1,
    idCoordinador: 2,
    idRepartidor: 3,
    idPedido: 4,
    idParada: 10,
    fechaSolicitada,
    fechaResultado: null,
    fechaReprogramada: null,
    resultado: null,
    ...overrides,
  });
}

describe('PrismaReprogramacionRepository', () => {
  let repo: PrismaReprogramacionRepository;

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) =>
      cb(prisma),
    );
    repo = new PrismaReprogramacionRepository(prisma as any);
  });

  it('guarda una solicitud nueva con parada y sin resultado', async () => {
    prisma.reprogramar.create.mockResolvedValue(fila());

    const guardada = await repo.guardar(buildReprogramacion({ id: null }));

    expect(prisma.reprogramar.create).toHaveBeenCalledWith({
      data: {
        idCoordinador: 2,
        idRepartidor: 3,
        idPedido: 4,
        idParada: 10,
        fechaSolicitada,
        fechaResultado: null,
        fechaReprogramada: null,
        resultado: null,
      },
    });
    expect(guardada.resultado).toBeNull();
    expect(guardada.idParada).toBe(10);
  });

  it('conserva un resultado rechazado al leer la reprogramación', async () => {
    prisma.reprogramar.findUnique.mockResolvedValue(
      fila({ resultado: false, fechaResultado }),
    );

    const encontrada = await repo.buscarPorId(1);

    expect(encontrada?.resultado).toBe(false);
    expect(encontrada?.fechaResultado).toEqual(fechaResultado);
  });

  it('conserva una solicitud sin resolver al leerla', async () => {
    prisma.reprogramar.findUnique.mockResolvedValue(fila());

    const encontrada = await repo.buscarPorId(1);

    expect(encontrada?.resultado).toBeNull();
    expect(encontrada?.fechaResultado).toBeNull();
    expect(encontrada?.idParada).toBe(10);
  });

  it('actualiza fecha y resultado al resolver', async () => {
    prisma.reprogramar.update.mockResolvedValue(
      fila({ resultado: true, fechaResultado, fechaReprogramada }),
    );

    const guardada = await repo.guardar(
      buildReprogramacion({
        fechaResultado,
        fechaReprogramada,
        resultado: true,
      }),
    );

    expect(prisma.reprogramar.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { fechaResultado, fechaReprogramada, resultado: true },
    });
    expect(guardada.resultado).toBe(true);
  });

  it('lista solicitudes con pedido, parada y personas relacionadas', async () => {
    prisma.reprogramar.findMany.mockResolvedValue([filaDetalle()]);

    const solicitudes = await repo.listar({ idRepartidor: 3 });

    expect(prisma.reprogramar.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { idRepartidor: 3 },
      }),
    );
    expect(solicitudes[0]?.pedido.destinatario).toBe('Ana Pérez');
    expect(solicitudes[0]?.pedido.idParada).toBe(10);
    expect(solicitudes[0]?.repartidor.nombre).toBe('Luis Gómez');
    expect(solicitudes[0]?.coordinador.nombre).toBe('Carla Díaz');
  });

  it('filtra las solicitudes por coordinador', async () => {
    prisma.reprogramar.findMany.mockResolvedValue([]);

    await repo.listar({ idCoordinador: 2 });

    expect(prisma.reprogramar.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { idCoordinador: 2 },
      }),
    );
  });

  it('encuentra una parada asignada al repartidor y su coordinador', async () => {
    prisma.parada.findFirst.mockResolvedValue({
      id: 10,
      estadoEjecucion: 'Pendiente',
      pedidoAsociados: [{ id: 4 }, { id: 5 }],
      reprogramaciones: [],
      rutas: [{ id: 7, idLogistico: 2 }],
    });

    const parada = await repo.buscarParadaParaReprogramar(10, 3);

    expect(parada).toEqual({
      id: 10,
      estadoEjecucion: 'Pendiente',
      idRuta: 7,
      idCoordinador: 2,
      pedidos: [4, 5],
      solicitudPendiente: false,
    });
    expect(prisma.parada.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 10 }),
      }),
    );
  });

  it('no encuentra la parada si no pertenece a una ruta del repartidor', async () => {
    prisma.parada.findFirst.mockResolvedValue(null);

    await expect(repo.buscarParadaParaReprogramar(10, 99)).resolves.toBeNull();
  });

  it('crea una solicitud por pedido y marca la parada como solicitada', async () => {
    prisma.reprogramar.create
      .mockResolvedValueOnce(fila({ idParada: 10 }))
      .mockResolvedValueOnce(fila({ id: 2, idPedido: 5, idParada: 10 }));

    const creadas = await repo.solicitarReprogramaciones({
      idCoordinador: 2,
      idRepartidor: 3,
      idParada: 10,
      pedidosIds: [4, 5],
      fechaSolicitada,
    });

    expect(prisma.reprogramar.create).toHaveBeenCalledTimes(2);
    expect(prisma.reprogramar.create).toHaveBeenNthCalledWith(1, {
      data: expect.objectContaining({ idPedido: 4, idParada: 10 }),
    });
    expect(prisma.reprogramar.create).toHaveBeenNthCalledWith(2, {
      data: expect.objectContaining({ idPedido: 5, idParada: 10 }),
    });
    expect(prisma.parada.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { estadoEjecucion: 'Reprogramacion_Solicitada' },
    });
    expect(creadas).toHaveLength(2);
  });

  it('aprueba: reprograma pedidos y resuelve toda la parada', async () => {
    prisma.reprogramar.findUnique.mockResolvedValue(
      fila({
        resultado: true,
        fechaResultado,
        fechaReprogramada,
      }),
    );

    const result = await repo.resolverPorParada(
      buildReprogramacion({
        fechaResultado,
        fechaReprogramada,
        resultado: true,
      }),
    );

    expect(prisma.pedido.updateMany).toHaveBeenCalledWith({
      where: { idParada: 10 },
      data: {
        estado: 'Pendiente',
        idRuta: null,
        idParada: null,
        fechaPrevista: fechaReprogramada,
        fechaEntrega: null,
      },
    });
    expect(prisma.parada.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { estadoEjecucion: 'Reprogramada' },
    });
    expect(prisma.reprogramar.updateMany).toHaveBeenCalledWith({
      where: { idParada: 10, resultado: null },
      data: {
        resultado: true,
        fechaResultado,
        fechaReprogramada,
      },
    });
    expect(result.resultado).toBe(true);
  });

  it('rechaza: marca pedidos y parada como fallidos', async () => {
    prisma.reprogramar.findUnique.mockResolvedValue(
      fila({ resultado: false, fechaResultado }),
    );

    await repo.resolverPorParada(
      buildReprogramacion({ fechaResultado, resultado: false }),
    );

    expect(prisma.pedido.updateMany).toHaveBeenCalledWith({
      where: { idParada: 10 },
      data: { estado: 'Fallido' },
    });
    expect(prisma.parada.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { estadoEjecucion: 'Fallida' },
    });
    expect(prisma.reprogramar.updateMany).toHaveBeenCalledWith({
      where: { idParada: 10, resultado: null },
      data: {
        resultado: false,
        fechaResultado,
        fechaReprogramada: null,
      },
    });
  });

  it('resuelve solo la fila cuando la solicitud no tiene parada', async () => {
    prisma.reprogramar.update.mockResolvedValue(
      fila({ idParada: null, resultado: false, fechaResultado }),
    );

    await repo.resolverPorParada(
      buildReprogramacion({
        idParada: null,
        fechaResultado,
        resultado: false,
      }),
    );

    expect(prisma.reprogramar.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        resultado: false,
        fechaResultado,
        fechaReprogramada: null,
      },
    });
    expect(prisma.parada.update).not.toHaveBeenCalled();
  });
});
