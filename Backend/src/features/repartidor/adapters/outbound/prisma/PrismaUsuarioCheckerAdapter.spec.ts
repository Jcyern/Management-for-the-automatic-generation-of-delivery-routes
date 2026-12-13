import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import { PrismaUsuarioCheckerAdapter } from './PrismaUsuarioCheckerAdapter.js';

function crearPrismaMock() {
  return {
    usuario: {
      findFirst: vi.fn(),
    },
  };
}

describe('PrismaUsuarioCheckerAdapter', () => {
  let prisma: ReturnType<typeof crearPrismaMock>;
  let adapter: PrismaUsuarioCheckerAdapter;

  beforeEach(() => {
    prisma = crearPrismaMock();
    adapter = new PrismaUsuarioCheckerAdapter(
      prisma as unknown as PrismaService,
    );
  });

  it('devuelve true si el usuario activo existe', async () => {
    prisma.usuario.findFirst.mockResolvedValue({ id: 1 });

    await expect(adapter.existe(1)).resolves.toBe(true);
    expect(prisma.usuario.findFirst).toHaveBeenCalledWith({
      where: { id: 1, eliminadoEn: null },
      select: { id: true },
    });
  });

  it('devuelve false si el usuario no existe o fue dado de baja', async () => {
    prisma.usuario.findFirst.mockResolvedValue(null);

    await expect(adapter.existe(99)).resolves.toBe(false);
  });
});
