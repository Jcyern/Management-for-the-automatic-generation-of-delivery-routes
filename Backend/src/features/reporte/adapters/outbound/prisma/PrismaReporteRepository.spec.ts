import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Reporte } from '../../../domain/Reporte.js';
import { PrismaReporteRepository } from './PrismaReporteRepository.js';

const tx = vi.hoisted(() => ({
  reporte: { create: vi.fn() },
  ruta: { update: vi.fn() },
}));

const prisma = vi.hoisted(() => ({
  $transaction: vi.fn(),
  reporte: { findUnique: vi.fn(), findMany: vi.fn() },
}));

describe('PrismaReporteRepository', () => {
  let repo: PrismaReporteRepository;

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.$transaction.mockImplementation(async (callback: any) => callback(tx));
    repo = new PrismaReporteRepository(prisma as any);
  });

  it('crea el reporte y lo asocia a la ruta en una transacción', async () => {
    tx.reporte.create.mockResolvedValue({
      id: 9,
      fecha: new Date('2026-11-30T10:00:00Z'),
      Entregado: true,
      EnTiempo: false,
      descripcion: 'Entregado tarde',
    });
    tx.ruta.update.mockResolvedValue({ id: 1, idReporte: 9 });

    const guardado = await repo.guardar(
      Reporte.crear(true, false, 'Entregado tarde'),
      1,
    );

    expect(tx.reporte.create).toHaveBeenCalledOnce();
    expect(tx.ruta.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { idReporte: 9 },
    });
    expect(guardado.id).toBe(9);
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  it('propaga el error si falla la asociación con la ruta', async () => {
    tx.reporte.create.mockResolvedValue({
      id: 9,
      fecha: new Date('2026-11-30T10:00:00Z'),
      Entregado: true,
      EnTiempo: true,
      descripcion: 'Entregado a tiempo',
    });
    tx.ruta.update.mockRejectedValue(new Error('Ruta no encontrada'));

    await expect(
      repo.guardar(Reporte.crear(true, true, 'Entregado a tiempo'), 99),
    ).rejects.toThrow('Ruta no encontrada');
  });
});
