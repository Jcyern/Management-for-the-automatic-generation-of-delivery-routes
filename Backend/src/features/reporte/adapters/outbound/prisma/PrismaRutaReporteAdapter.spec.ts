import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaRutaReporteAdapter } from './PrismaRutaReporteAdapter.js';

const prisma = vi.hoisted(() => ({ ruta: { findUnique: vi.fn() } }));

describe('PrismaRutaReporteAdapter', () => {
  let adapter: PrismaRutaReporteAdapter;

  beforeEach(() => {
    vi.resetAllMocks();
    adapter = new PrismaRutaReporteAdapter(prisma as any);
  });

  it('devuelve el repartidor asignado a la ruta', async () => {
    prisma.ruta.findUnique.mockResolvedValue({
      id: 1,
      asignada: { idrepartidor: 5 },
    });

    await expect(adapter.obtenerAsignacion(1)).resolves.toEqual({
      id: 1,
      idRepartidorAsignado: 5,
    });
    expect(prisma.ruta.findUnique).toHaveBeenCalledWith({
      where: { id: 1 },
      select: { id: true, asignada: { select: { idrepartidor: true } } },
    });
  });

  it('devuelve null como repartidor si la ruta no está asignada', async () => {
    prisma.ruta.findUnique.mockResolvedValue({ id: 1, asignada: null });

    await expect(adapter.obtenerAsignacion(1)).resolves.toEqual({
      id: 1,
      idRepartidorAsignado: null,
    });
  });

  it('devuelve null si la ruta no existe', async () => {
    prisma.ruta.findUnique.mockResolvedValue(null);

    await expect(adapter.obtenerAsignacion(99)).resolves.toBeNull();
  });
});
