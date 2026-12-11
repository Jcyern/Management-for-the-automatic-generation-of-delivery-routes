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
  centroDeDistribucion: { findUnique: vi.fn(), findFirst: vi.fn() },
  zona: { count: vi.fn() },
  reporte: { findUnique: vi.fn() },
  parada: { create: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
  asignar: { findFirst: vi.fn(), create: vi.fn() },
  validar: { create: vi.fn(), upsert: vi.fn() },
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
      idVehiculo: 10,
      idReporte: null,
      vehiculoProgramado: { id: 10, capacidad: 30, flotaID: 1 },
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
      idVehiculo: 10,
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
          idVehiculo: 10,
          zonasCubiertas: { connect: [{ id: 3 }] },
          pedidos: { connect: [{ id: 1 }, { id: 2 }] },
        }),
      }),
    );
    expect(prisma.parada.create).toHaveBeenCalledTimes(2);
    expect(resultado).toEqual(
      expect.objectContaining({
        id: 7,
        idReporte: null,
        vehiculo: { id: 10, capacidad: 30, flotaID: 1 },
      }),
    );
  });

  it('incluye el vehículo programado al listar rutas', async () => {
    prisma.ruta.findMany.mockResolvedValue([
      {
        id: 3,
        estado: 'Pendiente',
        fechaRealizacion: new Date('2026-11-04T10:00:00Z'),
        proporcionPedidosTipoEntrega: 100,
        cantidadTotalPedidos: 5,
        idLogistico: 1,
        idReporte: null,
        vehiculoProgramado: { id: 10, capacidad: 30, flotaID: 1 },
        logistico: { id: 1 },
        zonasCubiertas: [],
        pedidos: [],
        asignada: null,
        validada: null,
      },
    ]);

    await expect(repo.listar()).resolves.toEqual([
      expect.objectContaining({
        id: 3,
        vehiculo: { id: 10, capacidad: 30, flotaID: 1 },
      }),
    ]);
  });

  it('mapea la información ligera de estado', async () => {
    prisma.ruta.findUnique.mockResolvedValue({
      id: 1,
      estado: 'En_Curso',
      idLogistico: 5,
      idVehiculo: 10,
      asignada: { idrepartidor: 8 },
      validada: { aprobadoRechazado: true },
      realizada: { idRepartidor: 8 },
      paradas: [],
      _count: { pedidos: 4, paradas: 4 },
    });

    await expect(repo.obtenerEstadoInfo(1)).resolves.toEqual({
      id: 1,
      estado: 'En_Curso',
      idLogistico: 5,
      idVehiculo: 10,
      asignada: { idrepartidor: 8 },
      validada: { aprobadoRechazado: true },
      realizada: { idRepartidor: 8 },
      pedidosCount: 4,
      paradasCount: 4,
      paradasPendientes: 0,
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
    expect(prisma.pedido.updateMany).toHaveBeenCalledWith({
      where: { idRuta: 1 },
      data: { estado: 'En_Ruta' },
    });
    expect(prisma.parada.updateMany).toHaveBeenCalledWith({
      where: { rutas: { some: { id: 1 } } },
      data: { estadoEjecucion: 'Pendiente' },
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

describe('PrismaRutaRepository entregas', () => {
  let repo: PrismaRutaRepository;

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.$transaction.mockImplementation(async (cb: any) => cb(prisma));
    repo = new PrismaRutaRepository(prisma as any);
  });

  it('obtiene la parada solo cuando pertenece a la ruta', async () => {
    prisma.ruta.findUnique.mockResolvedValue({
      id: 1,
      estado: 'En_Curso',
      asignada: { idrepartidor: 5 },
      paradas: [
        {
          id: 10,
          estadoEjecucion: 'Pendiente',
          pedidoAsociados: [{ id: 100 }, { id: 101 }],
        },
      ],
    });

    const data = await repo.obtenerParadaParaEntrega(1, 10);

    expect(data).toEqual({
      idRuta: 1,
      estadoRuta: 'En_Curso',
      idRepartidorAsignado: 5,
      parada: {
        id: 10,
        estadoEjecucion: 'Pendiente',
        pedidos: [100, 101],
      },
    });
  });

  it('devuelve null si la parada no pertenece a la ruta', async () => {
    prisma.ruta.findUnique.mockResolvedValue({
      id: 1,
      estado: 'En_Curso',
      asignada: { idrepartidor: 5 },
      paradas: [],
    });

    await expect(repo.obtenerParadaParaEntrega(1, 99)).resolves.toBeNull();
  });

  it('actualiza parada y pedidos en una transacción', async () => {
    prisma.parada.update.mockResolvedValue({ id: 10 });
    prisma.pedido.updateMany.mockResolvedValue({ count: 2 });
    prisma.ruta.findUnique.mockResolvedValue({
      id: 1,
      estado: 'En_Curso',
      fechaRealizacion: new Date('2026-12-07T10:00:00Z'),
      proporcionPedidosTipoEntrega: 100,
      cantidadTotalPedidos: 2,
      idLogistico: 1,
      idReporte: null,
      logistico: { id: 1 },
      zonasCubiertas: [],
      pedidos: [],
      paradas: [],
      asignada: { idrepartidor: 5 },
      validada: null,
      realizada: { idRepartidor: 5 },
    });
    const fechaEntrega = new Date('2026-12-07T12:00:00Z');

    const ruta = await repo.registrarEntrega({
      idRuta: 1,
      idParada: 10,
      estado: 'Entregado',
      fechaEntrega,
      observacion: 'Recibido por portería',
    });

    expect(prisma.parada.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: {
        estadoEjecucion: 'Visitada',
        observacionEntrega: 'Recibido por portería',
      },
    });
    expect(prisma.pedido.updateMany).toHaveBeenCalledWith({
      where: { idParada: 10 },
      data: { estado: 'Entregado', fechaEntrega },
    });
    expect(ruta.id).toBe(1);
  });

  it('marca la parada y los pedidos como fallidos', async () => {
    prisma.parada.update.mockResolvedValue({ id: 10 });
    prisma.pedido.updateMany.mockResolvedValue({ count: 1 });
    prisma.ruta.findUnique.mockResolvedValue({
      id: 1,
      estado: 'En_Curso',
      fechaRealizacion: new Date('2026-12-07T10:00:00Z'),
      proporcionPedidosTipoEntrega: 100,
      cantidadTotalPedidos: 1,
      idLogistico: 1,
      idReporte: null,
      logistico: { id: 1 },
      zonasCubiertas: [],
      pedidos: [],
      paradas: [],
      asignada: { idrepartidor: 5 },
      validada: null,
      realizada: { idRepartidor: 5 },
    });

    await repo.registrarEntrega({
      idRuta: 1,
      idParada: 10,
      estado: 'Fallido',
      fechaEntrega: new Date(),
      observacion: null,
    });

    expect(prisma.parada.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { estadoEjecucion: 'Fallida', observacionEntrega: null },
    });
    expect(prisma.pedido.updateMany).toHaveBeenCalledWith({
      where: { idParada: 10 },
      data: { estado: 'Fallido', fechaEntrega: expect.any(Date) },
    });
  });

  it('guarda la solicitud de ajuste como rechazo estructurado de la ruta', async () => {
    const fecha = new Date('2026-12-10T10:00:00Z');
    prisma.validar.upsert.mockResolvedValue({
      idRuta: 1,
      idSupervisor: 3,
      fecha,
      observaciones: '[SOLICITUD_AJUSTE_RUTA]{"cambiarZonas":true}',
      aprobadoRechazado: false,
      supervisor: { id: 3, nombre: 'Supervisora' },
    });

    await repo.guardarSolicitudCambioRuta({
      idRuta: 1,
      idSupervisor: 3,
      fecha,
      observaciones: '[SOLICITUD_AJUSTE_RUTA]{"cambiarZonas":true}',
    });

    expect(prisma.validar.upsert).toHaveBeenCalledWith({
      where: { idRuta: 1 },
      create: {
        idRuta: 1,
        idSupervisor: 3,
        fecha,
        observaciones: '[SOLICITUD_AJUSTE_RUTA]{"cambiarZonas":true}',
        aprobadoRechazado: false,
      },
      update: {
        idSupervisor: 3,
        fecha,
        observaciones: '[SOLICITUD_AJUSTE_RUTA]{"cambiarZonas":true}',
        aprobadoRechazado: false,
      },
      include: { supervisor: true },
    });
  });

  it('comprueba que todas las zonas sugeridas existen', async () => {
    prisma.zona.count.mockResolvedValue(2);

    await expect(repo.zonasExisten([2, 3, 3])).resolves.toBe(true);
    expect(prisma.zona.count).toHaveBeenCalledWith({
      where: { id: { in: [2, 3] } },
    });

    prisma.zona.count.mockResolvedValue(1);
    await expect(repo.zonasExisten([2, 3])).resolves.toBe(false);
  });

  it('considera válida una lista vacía de zonas', async () => {
    await expect(repo.zonasExisten([])).resolves.toBe(true);
    expect(prisma.zona.count).not.toHaveBeenCalled();
  });
});
