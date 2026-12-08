import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Reprogramacion } from '../../../domain/Reprogramacion.js';
import { PrismaReprogramacionRepository } from './PrismaReprogramacionRepository.js';

const prisma = vi.hoisted(() => ({
  reprogramar: {
    create: vi.fn(),
    update: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  pedido: {
    findFirst: vi.fn(),
  },
}));

const fechaSolicitada = new Date('2026-11-30T10:00:00Z');
const fechaResultado = new Date('2026-11-30T12:00:00Z');

const fila = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  idCoordinador: 2,
  idRepartidor: 3,
  idPedido: 4,
  fechaSolicitada,
  fechaResultado: null,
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
    idCentro: 1,
    idCoordinador: 2,
    centro: { id: 1, nombre: 'Centro Habana' },
  },
  repartidor: { idUser: 3, nombre: 'Luis Gómez' },
  coordinador: { idUser: 2, nombre: 'Carla Díaz' },
});

describe('PrismaReprogramacionRepository', () => {
  let repo: PrismaReprogramacionRepository;

  beforeEach(() => {
    vi.resetAllMocks();
    repo = new PrismaReprogramacionRepository(prisma as any);
  });

  it('guarda una solicitud nueva sin resultado ni fecha de resolución', async () => {
    prisma.reprogramar.create.mockResolvedValue(fila());

    const guardada = await repo.guardar(
      Reprogramacion.rehidratar({
        id: null,
        idCoordinador: 2,
        idRepartidor: 3,
        idPedido: 4,
        fechaSolicitada,
        fechaResultado: null,
        resultado: null,
      }),
    );

    expect(prisma.reprogramar.create).toHaveBeenCalledWith({
      data: {
        idCoordinador: 2,
        idRepartidor: 3,
        idPedido: 4,
        fechaSolicitada,
        fechaResultado: null,
        resultado: null,
      },
    });
    expect(guardada.resultado).toBeNull();
    expect(guardada.fechaResultado).toBeNull();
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
  });

  it('actualiza la fecha y el resultado al resolver', async () => {
    prisma.reprogramar.update.mockResolvedValue(
      fila({ resultado: true, fechaResultado }),
    );
    const resuelta = Reprogramacion.rehidratar({
      id: 1,
      idCoordinador: 2,
      idRepartidor: 3,
      idPedido: 4,
      fechaSolicitada,
      fechaResultado,
      resultado: true,
    });

    const guardada = await repo.guardar(resuelta);

    expect(prisma.reprogramar.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { fechaResultado, resultado: true },
    });
    expect(guardada.resultado).toBe(true);
  });

  it('lista solicitudes con pedido y personas relacionadas', async () => {
    prisma.reprogramar.findMany.mockResolvedValue([filaDetalle()]);

    const solicitudes = await repo.listar({ idRepartidor: 3 });

    expect(prisma.reprogramar.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { idRepartidor: 3 },
      }),
    );
    expect(solicitudes[0]?.pedido.destinatario).toBe('Ana Pérez');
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

  it('encuentra un pedido asignado al repartidor', async () => {
    prisma.pedido.findFirst.mockResolvedValue({
      id: 4,
      idCoordinador: 2,
    });

    const pedido = await repo.buscarPedidoDeRepartidor(4, 3);

    expect(pedido).toEqual({ id: 4, idCoordinador: 2 });
    expect(prisma.pedido.findFirst).toHaveBeenCalledWith({
      where: {
        id: 4,
        ruta: {
          is: {
            asignada: {
              is: { idrepartidor: 3 },
            },
          },
        },
      },
      select: { id: true, idCoordinador: true },
    });
  });
});
