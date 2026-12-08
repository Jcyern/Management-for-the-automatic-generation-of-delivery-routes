import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaRutaRepository } from './PrismaRutaRepository.js';

const prisma = vi.hoisted(() => ({
  ruta: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  logistico: { findUnique: vi.fn() },
  pedido: { findMany: vi.fn(), updateMany: vi.fn() },
  inclusionPedidoRuta: { createMany: vi.fn() },
  centroDeDistribucion: { findUnique: vi.fn(), findFirst: vi.fn() },
  reporte: { findUnique: vi.fn() },
  parada: { create: vi.fn() },
  asignar: { findFirst: vi.fn(), create: vi.fn() },
  validar: { create: vi.fn() },
  realizar: { create: vi.fn() },
  $transaction: vi.fn(),
}));

describe('PrismaRutaRepository', () => {
  let repo: PrismaRutaRepository;

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.$transaction.mockImplementation(async (cb: any) => cb(prisma));
    repo = new PrismaRutaRepository(prisma as any);
  });

  it('crea ruta, paradas y relaciones en una transacción', async () => {
    prisma.ruta.create.mockResolvedValue({ id: 7 });
    prisma.parada.create.mockResolvedValue({});
    prisma.ruta.findUnique.mockResolvedValue({
      id: 7,
      estado: 'Pendiente',
      fechaRealizacion: new Date('2026-11-04T10:00:00Z'),
      proporcionPedidosTipoEntrega: 100,
      cantidadTotalPedidos: 2,
      idLogistico: 1,
      idReporte: null,
      logistico: { id: 1 },
      zonasCubiertas: [{ id: 3 }],
      pedidos: [{ id: 1 }, { id: 2 }],
      paradas: [],
    });

    const resultado = await repo.crearRutaConParadas({
      fechaRealizacion: new Date('2026-11-04T10:00:00Z'),
      proporcionPedidosTipoEntrega: 100,
      cantidadTotalPedidos: 2,
      idLogistico: 1,
      zonasIds: [3],
      pedidosIds: [1, 2],
      paradas: [
        {
          pedidoId: 1,
          orden: 1,
          distanciaDesdeAnteriorKm: 1.234,
          tiempoEstimadoMin: 3,
        },
        {
          pedidoId: 2,
          orden: 2,
          distanciaDesdeAnteriorKm: 2.345,
          tiempoEstimadoMin: 6,
        },
      ],
    });

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(prisma.ruta.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          zonasCubiertas: { connect: [{ id: 3 }] },
          pedidos: { connect: [{ id: 1 }, { id: 2 }] },
        }),
      }),
    );
    expect(prisma.inclusionPedidoRuta.createMany).toHaveBeenCalledWith({
      data: [
        {
          idPedido: 1,
          idRuta: 7,
          fechaInclusion: new Date('2026-11-04T10:00:00Z'),
        },
        {
          idPedido: 2,
          idRuta: 7,
          fechaInclusion: new Date('2026-11-04T10:00:00Z'),
        },
      ],
      skipDuplicates: true,
    });
    expect(prisma.parada.create).toHaveBeenCalledTimes(2);
    expect(resultado).toEqual(expect.objectContaining({ id: 7, idReporte: null }));
  });

  it('mapea la información ligera de estado', async () => {
    prisma.ruta.findUnique.mockResolvedValue({
      id: 1,
      estado: 'En_Curso',
      idLogistico: 5,
      asignada: { idrepartidor: 8 },
      validada: { aprobadoRechazado: true },
      realizada: { idRepartidor: 8 },
      _count: { pedidos: 4, paradas: 4 },
    });

    await expect(repo.obtenerEstadoInfo(1)).resolves.toEqual({
      id: 1,
      estado: 'En_Curso',
      idLogistico: 5,
      asignada: { idrepartidor: 8 },
      validada: { aprobadoRechazado: true },
      realizada: { idRepartidor: 8 },
      pedidosCount: 4,
      paradasCount: 4,
    });
  });

  it('traduce idReporte y relaciones al actualizar', async () => {
    prisma.ruta.update.mockResolvedValue({
      id: 1,
      estado: 'Pendiente',
      fechaRealizacion: new Date('2026-11-04T10:00:00Z'),
      proporcionPedidosTipoEntrega: 100,
      cantidadTotalPedidos: 2,
      idLogistico: 1,
      idReporte: 5,
      logistico: { id: 1 },
      zonasCubiertas: [{ id: 2 }],
      pedidos: [{ id: 1 }],
      paradas: [],
      asignada: null,
      validada: null,
      realizada: null,
    });

    await repo.actualizar(1, { idReporte: 5, zonasIds: [2] });

    expect(prisma.ruta.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        data: expect.objectContaining({
          reporte: { connect: { id: 5 } },
          zonasCubiertas: { set: [{ id: 2 }] },
        }),
      }),
    );
  });

  it('crea Realizar y cambia el estado en una transacción', async () => {
    prisma.realizar.create.mockResolvedValue({ idRuta: 1 });
    prisma.ruta.update.mockResolvedValue({
      id: 1,
      estado: 'En_Curso',
      fechaRealizacion: new Date('2026-11-04T10:00:00Z'),
      proporcionPedidosTipoEntrega: 100,
      cantidadTotalPedidos: 1,
      idLogistico: 1,
      idReporte: null,
      logistico: { id: 1 },
      zonasCubiertas: [],
      asignada: null,
      validada: { aprobadoRechazado: true },
    });

    const resultado = await repo.iniciarRuta({
      idRuta: 1,
      idRepartidor: 5,
      idVehiculo: 10,
    });

    expect(prisma.realizar.create).toHaveBeenCalledWith({
      data: { idRuta: 1, idRepartidor: 5, idVehiculo: 10 },
    });
    expect(prisma.ruta.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { estado: 'En_Curso' } }),
    );
    expect(resultado).toEqual(expect.objectContaining({ id: 1, estado: 'En_Curso' }));
  });

  it('devuelve read models de resumen al listar', async () => {
    prisma.ruta.findMany.mockResolvedValue([
      {
        id: 3,
        estado: 'Pendiente',
        fechaRealizacion: new Date('2026-11-04T10:00:00Z'),
        proporcionPedidosTipoEntrega: 100,
        cantidadTotalPedidos: 1,
        idLogistico: 1,
        idReporte: null,
        logistico: { id: 1 },
        zonasCubiertas: [],
        asignada: null,
        validada: null,
      },
    ]);

    const rutas = await repo.listar();

    expect(rutas).toHaveLength(1);
    expect(rutas[0]).toEqual(
      expect.objectContaining({ id: 3, logistico: { id: 1 } }),
    );
  });
});
