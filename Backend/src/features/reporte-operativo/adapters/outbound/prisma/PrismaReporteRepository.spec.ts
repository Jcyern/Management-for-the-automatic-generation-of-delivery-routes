import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaReporteRepository } from './PrismaReporteRepository.js';

const prisma = vi.hoisted(() => ({
  pedido: { findMany: vi.fn() },
  reprogramar: { groupBy: vi.fn() },
  repartidor: { findMany: vi.fn() },
}));

describe('PrismaReporteRepository', () => {
  let repo: PrismaReporteRepository;

  beforeEach(() => {
    vi.resetAllMocks();
    repo = new PrismaReporteRepository(prisma as never);
  });

  it('cuenta pedidos únicos por tipo y urgencia', async () => {
    const fechaDesde = new Date('2026-01-01T00:00:00Z');
    prisma.pedido.findMany.mockResolvedValue([
      {
        tipoEntrega: 'Paqueteria',
        prioridad: 'Urgente',
        estado: 'Entregado',
        reprogramaciones: [],
      },
      {
        tipoEntrega: 'Perecederos',
        prioridad: 'Baja',
        estado: 'Fallido',
        reprogramaciones: [{ id: 1 }],
      },
    ]);

    const resultado = await repo.listarPedidosParaDistribucion({
      idCentros: [10],
      fechaDesde,
    });

    expect(prisma.pedido.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          idCentro: { in: [10] },
          fechaPrevista: { gte: fechaDesde },
        },
      }),
    );
    expect(resultado).toEqual([
      {
        tipoEntrega: 'paqueteria',
        prioridad: 'urgente',
        estado: 'entregado',
        tieneReprogramacion: false,
      },
      {
        tipoEntrega: 'perecederos',
        prioridad: 'baja',
        estado: 'fallido',
        tieneReprogramacion: true,
      },
    ]);
  });

  it('cuenta fallos y reprogramaciones sin historial de inclusiones', async () => {
    prisma.pedido.findMany.mockResolvedValue([
      {
        id: 5,
        destinatario: 'Eva',
        prioridad: 'Baja',
        estado: 'Fallido',
        centro: { id: 10, nombre: 'Centro Habana' },
        coordinador: { idUser: 8, nombre: 'Marta' },
        zona: { nombre: 'Vedado' },
        reprogramaciones: [{ id: 1 }, { id: 2 }],
      },
    ]);

    const resultado = await repo.listarIncumplimientos({});

    expect(resultado).toEqual([
      {
        idPedido: 5,
        destinatario: 'Eva',
        idCentro: 10,
        centro: 'Centro Habana',
        idCoordinador: 8,
        coordinador: 'Marta',
        zona: 'Vedado',
        prioridad: 'baja',
        entregasFallidas: 1,
        reprogramaciones: 2,
      },
    ]);
  });

  it('agrupa reprogramaciones por repartidor y su flota', async () => {
    prisma.reprogramar.groupBy.mockResolvedValue([
      { idRepartidor: 7, _count: { _all: 4 } },
    ]);
    prisma.repartidor.findMany.mockResolvedValue([
      {
        idUser: 7,
        nombre: 'Ana',
        idFlota: 2,
        flota: { nombre: 'Flota Norte' },
      },
    ]);

    const resultado = await repo.listarReprogramadores({});

    expect(resultado).toEqual([
      {
        idRepartidor: 7,
        repartidor: 'Ana',
        idFlota: 2,
        flota: 'Flota Norte',
        reprogramaciones: 4,
      },
    ]);
  });
});
