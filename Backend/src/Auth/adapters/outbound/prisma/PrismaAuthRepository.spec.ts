import { Test, type TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../../../prismaModule/prisma.service.js';
import { PrismaAuthRepository } from './PrismaAuthRepository.js';

const prisma = {
  usuario: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  repartidor: { create: vi.fn() },
  coordinadorLogistico: { create: vi.fn() },
  logistico: { create: vi.fn() },
  supervisorLogistico: { create: vi.fn() },
  administrador: { create: vi.fn() },
  $transaction: vi.fn(),
};

describe('PrismaAuthRepository', () => {
  let repo: PrismaAuthRepository;

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.$transaction.mockImplementation(
      async (cb: (tx: unknown) => unknown) => cb(prisma),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PrismaAuthRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repo = module.get(PrismaAuthRepository);
  });

  it('mapea el usuario con sus perfiles al buscar por correo', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: 1,
      correo: 'ana@rutas.local',
      nombre: 'Ana',
      password: 'hash',
      rol: 'COORDINADOR',
      coordinador: {
        idUser: 1,
        nombre: 'Ana',
        especialidad: 'LOGISTICO',
        logistico: { id: 1, nombre: 'Ana' },
        supervisor: null,
        administrador: null,
      },
      repartidor: null,
    });

    const resultado = await repo.buscarPorCorreo('ana@rutas.local');

    expect(prisma.usuario.findUnique).toHaveBeenCalledWith({
      where: { correo: 'ana@rutas.local' },
      include: expect.any(Object),
    });
    expect(resultado).toEqual({
      id: 1,
      correo: 'ana@rutas.local',
      nombre: 'Ana',
      password: 'hash',
      rol: 'COORDINADOR',
      coordinador: {
        idUser: 1,
        nombre: 'Ana',
        especialidad: 'LOGISTICO',
        logistico: { id: 1, nombre: 'Ana' },
        supervisor: null,
        administrador: null,
      },
      repartidor: null,
    });
  });

  it('mapea el repartidor con centros y flota', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: 2,
      correo: 'rep@rutas.local',
      nombre: 'Rep',
      password: 'hash',
      rol: 'REPARTIDOR',
      coordinador: null,
      repartidor: {
        idUser: 2,
        nombre: 'Rep',
        edad: 30,
        idFlota: 2,
        centros: [{ id: 1, nombre: 'Centro' }],
        flota: { id: 2, nombre: 'Flota' },
      },
    });

    const resultado = await repo.buscarPorCorreo('rep@rutas.local');

    expect(resultado?.repartidor).toEqual({
      idUser: 2,
      nombre: 'Rep',
      edad: 30,
      idFlota: 2,
      centros: [{ id: 1, nombre: 'Centro' }],
      flota: { id: 2, nombre: 'Flota' },
    });
  });

  it('devuelve null si el correo no existe', async () => {
    prisma.usuario.findUnique.mockResolvedValue(null);

    await expect(repo.buscarPorCorreo('nadie@rutas.local')).resolves.toBeNull();
  });

  it('indica si el correo existe', async () => {
    prisma.usuario.findUnique.mockResolvedValue({ id: 1 });
    await expect(repo.existePorCorreo('ana@rutas.local')).resolves.toBe(true);

    prisma.usuario.findUnique.mockResolvedValue(null);
    await expect(repo.existePorCorreo('nadie@rutas.local')).resolves.toBe(false);
  });

  it('actualiza la contraseña', async () => {
    await repo.actualizarPassword(1, 'nuevo-hash');

    expect(prisma.usuario.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { password: 'nuevo-hash' },
    });
  });

  it('registra un repartidor en una transacción', async () => {
    prisma.usuario.create.mockResolvedValue({
      id: 7,
      correo: 'rep@rutas.local',
      nombre: 'Rep',
      rol: 'REPARTIDOR',
      password: 'hash',
    });

    const resultado = await repo.registrar({
      email: 'rep@rutas.local',
      passwordHash: 'hash',
      nombre: 'Rep',
      esCoordinador: false,
      edad: 30,
      idFlota: 2,
      centrosIds: [1],
      especialidad: null,
      centrosCrearIds: [],
      centrosValidarIds: [],
    });

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(prisma.usuario.create).toHaveBeenCalledWith({
      data: {
        correo: 'rep@rutas.local',
        password: 'hash',
        nombre: 'Rep',
        rol: 'REPARTIDOR',
      },
    });
    expect(prisma.repartidor.create).toHaveBeenCalledWith({
      data: {
        idUser: 7,
        nombre: 'Rep',
        edad: 30,
        idFlota: 2,
        centros: { connect: [{ id: 1 }] },
      },
    });
    expect(prisma.coordinadorLogistico.create).not.toHaveBeenCalled();
    expect(resultado).toEqual({
      id: 7,
      correo: 'rep@rutas.local',
      nombre: 'Rep',
      rol: 'REPARTIDOR',
    });
  });

  it('registra un administrador con su perfil', async () => {
    prisma.usuario.create.mockResolvedValue({
      id: 9,
      correo: 'admin@rutas.local',
      nombre: 'Admin',
      rol: 'COORDINADOR',
      password: 'hash',
    });

    await repo.registrar({
      email: 'admin@rutas.local',
      passwordHash: 'hash',
      nombre: 'Admin',
      esCoordinador: true,
      edad: null,
      idFlota: null,
      centrosIds: [],
      especialidad: 'ADMINISTRADOR',
      centrosCrearIds: [1],
      centrosValidarIds: [2],
    });

    expect(prisma.coordinadorLogistico.create).toHaveBeenCalledWith({
      data: {
        idUser: 9,
        nombre: 'Admin',
        especialidad: 'ADMINISTRADOR',
        centrosCrearRuta: { connect: [{ id: 1 }] },
        centrosValidarRuta: { connect: [{ id: 2 }] },
      },
    });
    expect(prisma.administrador.create).toHaveBeenCalledWith({
      data: { id: 9, nombre: 'Admin' },
    });
    expect(prisma.repartidor.create).not.toHaveBeenCalled();
  });
});
