import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaReporteRepository } from './PrismaReporteRepository.js';

const prisma = vi.hoisted(() => ({
  inclusionPedidoRuta: { groupBy: vi.fn() },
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

  it('cuenta las inclusiones reales de cada pedido en rutas', async () => {
    prisma.inclusionPedidoRuta.groupBy.mockResolvedValue([
      { idPedido: 1, _count: { _all: 3 } },
      { idPedido: 2, _count: { _all: 1 } },
    ]);
    prisma.pedido.findMany.mockResolvedValue([
      {
        id: 2,
        destinatario: 'Luis',
        prioridad: 'Media',
        zona: { nombre: 'Centro' },
        centro: { nombre: 'Centro Habana' },
      },
      {
        id: 1,
        destinatario: 'Ana',
        prioridad: 'Urgente',
        zona: { nombre: 'Vedado' },
        centro: { nombre: 'Centro Habana' },
      },
    ]);

    const resultado = await repo.listarPedidosMasGestionados({
      idCentros: [10],
      fechaDesde: new Date('2026-01-01T00:00:00Z'),
    });

    expect(prisma.inclusionPedidoRuta.groupBy).toHaveBeenCalledWith({
      by: ['idPedido'],
      where: {
        pedido: { idCentro: { in: [10] } },
        fechaInclusion: {
          gte: new Date('2026-01-01T00:00:00Z'),
        },
      },
      _count: { _all: true },
    });
    expect(resultado).toEqual([
      {
        idPedido: 1,
        destinatario: 'Ana',
        zona: 'Vedado',
        prioridad: 'urgente',
        centro: 'Centro Habana',
        totalInclusiones: 3,
      },
      {
        idPedido: 2,
        destinatario: 'Luis',
        zona: 'Centro',
        prioridad: 'media',
        centro: 'Centro Habana',
        totalInclusiones: 1,
      },
    ]);
  });

  it('cuenta fallos y reprogramaciones para la tasa de incumplimiento', async () => {
    prisma.inclusionPedidoRuta.groupBy.mockResolvedValue([
      { idPedido: 5, _count: { _all: 2 } },
    ]);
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

    expect(resultado[0]).toMatchObject({
      idPedido: 5,
      centro: 'Centro Habana',
      coordinador: 'Marta',
      totalInclusiones: 2,
      entregasFallidas: 1,
      reprogramaciones: 2,
    });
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
