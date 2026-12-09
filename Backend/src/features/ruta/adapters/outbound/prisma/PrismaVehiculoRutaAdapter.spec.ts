import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaVehiculoRutaAdapter } from './PrismaVehiculoRutaAdapter.js';

const prisma = vi.hoisted(() => ({
  vehiculo: { findUnique: vi.fn() },
  repartidor: { findUnique: vi.fn() },
}));

describe('PrismaVehiculoRutaAdapter', () => {
  let adapter: PrismaVehiculoRutaAdapter;

  beforeEach(() => {
    vi.resetAllMocks();
    adapter = new PrismaVehiculoRutaAdapter(prisma as any);
  });

  it('lee capacidad y flota del vehículo', async () => {
    prisma.vehiculo.findUnique.mockResolvedValue({
      id: 10,
      capacidad: 30,
      flotaID: 4,
    });

    await expect(adapter.obtenerVehiculo(10)).resolves.toEqual({
      id: 10,
      capacidad: 30,
      idFlota: 4,
    });
    expect(prisma.vehiculo.findUnique).toHaveBeenCalledWith({
      where: { id: 10 },
      select: { id: true, capacidad: true, flotaID: true },
    });
  });

  it('devuelve null si el vehículo no existe', async () => {
    prisma.vehiculo.findUnique.mockResolvedValue(null);

    await expect(adapter.obtenerVehiculo(99)).resolves.toBeNull();
  });

  it('lee la flota del repartidor por idUser', async () => {
    prisma.repartidor.findUnique.mockResolvedValue({ idFlota: 4 });

    await expect(adapter.obtenerIdFlotaRepartidor(5)).resolves.toBe(4);
    expect(prisma.repartidor.findUnique).toHaveBeenCalledWith({
      where: { idUser: 5 },
      select: { idFlota: true },
    });
  });

  it('devuelve null si el repartidor no existe', async () => {
    prisma.repartidor.findUnique.mockResolvedValue(null);

    await expect(adapter.obtenerIdFlotaRepartidor(99)).resolves.toBeNull();
  });
});
