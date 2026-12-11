import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import { PrismaUsuarioRepository } from './PrismaUsuarioRepository.js';

function crearPrismaMock() {
  return {
    usuario: {
      findMany: vi.fn(),
    },
  };
}

describe('PrismaUsuarioRepository', () => {
  let prisma: ReturnType<typeof crearPrismaMock>;
  let repository: PrismaUsuarioRepository;

  beforeEach(() => {
    prisma = crearPrismaMock();
    repository = new PrismaUsuarioRepository(
      prisma as unknown as PrismaService,
    );
  });

  it('lista los usuarios con sus perfiles en orden ascendente', async () => {
    prisma.usuario.findMany.mockResolvedValue([
      {
        id: 1,
        correo: 'coordinador@rutas.local',
        nombre: 'Coordinador',
        rol: 'COORDINADOR',
        coordinador: {
          especialidad: 'SUPERVISOR',
          centrosCrearRuta: [{ id: 1, nombre: 'Centro Norte' }],
          centrosValidarRuta: [],
        },
        repartidor: null,
      },
      {
        id: 2,
        correo: 'repartidor@rutas.local',
        nombre: 'Repartidor',
        rol: 'REPARTIDOR',
        coordinador: null,
        repartidor: {
          edad: 28,
          flota: { id: 3, nombre: 'Flota Sur' },
          centros: [{ id: 2, nombre: 'Centro Sur' }],
        },
      },
    ]);

    const usuarios = await repository.listar();

    expect(prisma.usuario.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { id: 'asc' } }),
    );
    expect(usuarios).toEqual([
      {
        id: 1,
        correo: 'coordinador@rutas.local',
        nombre: 'Coordinador',
        rol: 'COORDINADOR',
        coordinador: {
          especialidad: 'SUPERVISOR',
          centrosCrearRuta: [{ id: 1, nombre: 'Centro Norte' }],
          centrosValidarRuta: [],
        },
        repartidor: null,
      },
      {
        id: 2,
        correo: 'repartidor@rutas.local',
        nombre: 'Repartidor',
        rol: 'REPARTIDOR',
        coordinador: null,
        repartidor: {
          edad: 28,
          flota: { id: 3, nombre: 'Flota Sur' },
          centros: [{ id: 2, nombre: 'Centro Sur' }],
        },
      },
    ]);
  });
});
