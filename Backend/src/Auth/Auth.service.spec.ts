import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { compare, hash } from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UsuarioAutenticado } from './domain/auth.types.js';
import {
  AUTH_REPOSITORY,
  type AuthRepositoryPort,
} from './application/ports/AuthRepositoryPort.js';
import { AuthService } from './Auth.service.js';
import { RolEfectivo } from './roles.js';

const authRepo = {
  buscarPorCorreo: vi.fn(),
  existePorCorreo: vi.fn(),
  actualizarPassword: vi.fn(),
  registrar: vi.fn(),
};

const jwt = {
  signAsync: vi.fn().mockResolvedValue('token-de-prueba'),
};

const usuarioBase: UsuarioAutenticado = {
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
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    vi.resetAllMocks();
    jwt.signAsync.mockResolvedValue('token-de-prueba');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: AUTH_REPOSITORY, useValue: authRepo as AuthRepositoryPort },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  it('hace login con contraseña hasheada y devuelve token', async () => {
    authRepo.buscarPorCorreo.mockResolvedValue({
      ...usuarioBase,
      password: await hash('Secreta123', 4),
    });

    const resultado = await service.login({
      email: 'ana@rutas.local',
      password: 'Secreta123',
    });

    expect(authRepo.buscarPorCorreo).toHaveBeenCalledWith('ana@rutas.local');
    expect(resultado.access_token).toBe('token-de-prueba');
    expect(resultado.user).not.toHaveProperty('password');
    expect(resultado.user.rolEfectivo).toBe(RolEfectivo.LOGISTICO);
    expect(jwt.signAsync).toHaveBeenCalledWith({
      sub: 1,
      email: 'ana@rutas.local',
      rol: RolEfectivo.LOGISTICO,
    });
  });

  it('rechaza credenciales incorrectas', async () => {
    authRepo.buscarPorCorreo.mockResolvedValue({
      ...usuarioBase,
      password: await hash('Secreta123', 4),
    });

    await expect(
      service.login({
        email: 'ana@rutas.local',
        password: 'otra',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza un correo inexistente', async () => {
    authRepo.buscarPorCorreo.mockResolvedValue(null);

    await expect(
      service.login({
        email: 'nadie@rutas.local',
        password: 'x',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('migra una contraseña en texto plano a hash en el login', async () => {
    authRepo.buscarPorCorreo.mockResolvedValue({
      ...usuarioBase,
      password: 'Secreta123',
    });

    await service.login({
      email: 'ana@rutas.local',
      password: 'Secreta123',
    });

    expect(authRepo.actualizarPassword).toHaveBeenCalledOnce();

    const [id, passwordHash] = authRepo.actualizarPassword.mock.calls[0]!;
    expect(id).toBe(1);
    expect(passwordHash).not.toBe('Secreta123');
    expect(await compare('Secreta123', passwordHash)).toBe(true);
  });

  it('registra un repartidor con hash y sin contraseña en la respuesta', async () => {
    authRepo.existePorCorreo.mockResolvedValue(false);
    authRepo.registrar.mockResolvedValue({
      id: 7,
      correo: 'rep@rutas.local',
      nombre: 'Rep',
      rol: 'REPARTIDOR',
    });

    const resultado = await service.register({
      email: 'rep@rutas.local',
      password: 'Secreta123',
      nombre: 'Rep',
      rol: RolEfectivo.REPARTIDOR,
      edad: 30,
      idFlota: 2,
      centrosIds: [1],
    });

    expect(resultado).not.toHaveProperty('password');
    expect(resultado.rolEfectivo).toBe(RolEfectivo.REPARTIDOR);
    expect(authRepo.registrar).toHaveBeenCalledOnce();

    const data = authRepo.registrar.mock.calls[0]![0];
    expect(data).toMatchObject({
      email: 'rep@rutas.local',
      nombre: 'Rep',
      esCoordinador: false,
      edad: 30,
      idFlota: 2,
      centrosIds: [1],
      especialidad: null,
    });
    expect(await compare('Secreta123', data.passwordHash)).toBe(true);
  });

  it('registra un administrador con su perfil', async () => {
    authRepo.existePorCorreo.mockResolvedValue(false);
    authRepo.registrar.mockResolvedValue({
      id: 9,
      correo: 'admin@rutas.local',
      nombre: 'Admin',
      rol: 'COORDINADOR',
    });

    await service.register({
      email: 'admin@rutas.local',
      password: 'Secreta123',
      nombre: 'Admin',
      rol: RolEfectivo.ADMINISTRADOR,
      centrosCrearIds: [1],
      centrosValidarIds: [1],
    });

    expect(authRepo.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        esCoordinador: true,
        especialidad: 'ADMINISTRADOR',
        centrosCrearIds: [1],
        centrosValidarIds: [1],
      }),
    );
  });

  it('rechaza un correo duplicado', async () => {
    authRepo.existePorCorreo.mockResolvedValue(true);

    await expect(
      service.register({
        email: 'ana@rutas.local',
        password: 'Secreta123',
        nombre: 'Ana',
        rol: RolEfectivo.LOGISTICO,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
