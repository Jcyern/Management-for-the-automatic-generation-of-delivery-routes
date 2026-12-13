import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CredencialesInvalidasError } from '../../domain/AuthErrors.js';
import { RolEfectivo } from '../../domain/RolEfectivo.js';
import type { AuthRepositoryPort } from '../ports/AuthRepositoryPort.js';
import type { PasswordHasherPort } from '../ports/PasswordHasherPort.js';
import type { TokenGeneratorPort } from '../ports/TokenGeneratorPort.js';
import { LoginUseCase } from './LoginUseCase.js';

const repository = {
  buscarPorCorreo: vi.fn(),
  registrarUsuario: vi.fn(),
  actualizarPassword: vi.fn(),
};

const hasher = {
  hash: vi.fn(),
  verify: vi.fn(),
  needsRehash: vi.fn(),
};

const tokens = {
  generate: vi.fn(),
};

const usuarioBase = {
  id: 1,
  correo: 'ana@rutas.local',
  password: 'hash:Secreta123',
  nombre: 'Ana',
  rol: 'COORDINADOR',
  eliminadoEn: null,
  coordinador: {
    especialidad: 'LOGISTICO',
    logistico: { id: 1, nombre: 'Ana' },
    supervisor: null,
    administrador: null,
    centrosCrearRuta: [{ id: 10, nombre: 'Centro Norte' }],
    centrosValidarRuta: [],
  },
  repartidor: null,
};

describe('LoginUseCase', () => {
  let useCase: LoginUseCase;

  beforeEach(() => {
    vi.clearAllMocks();
    hasher.hash.mockImplementation(async (plain: string) => `hash:${plain}`);
    hasher.verify.mockImplementation(
      async (plain: string, stored: string) => stored === `hash:${plain}`,
    );
    hasher.needsRehash.mockReturnValue(false);
    tokens.generate.mockResolvedValue('token-de-prueba');

    useCase = new LoginUseCase(
      repository as unknown as AuthRepositoryPort,
      hasher as unknown as PasswordHasherPort,
      tokens as unknown as TokenGeneratorPort,
    );
  });

  it('hace login con contraseña hasheada y devuelve token', async () => {
    repository.buscarPorCorreo.mockResolvedValue(usuarioBase);

    const resultado = await useCase.execute({
      email: 'ana@rutas.local',
      password: 'Secreta123',
    });

    expect(resultado.accessToken).toBe('token-de-prueba');
    expect(resultado.user).not.toHaveProperty('password');
    expect(resultado.user.rolEfectivo).toBe(RolEfectivo.LOGISTICO);
    expect(resultado.user.coordinador).toEqual(
      usuarioBase.coordinador,
    );
    expect(tokens.generate).toHaveBeenCalledWith({
      sub: 1,
      email: 'ana@rutas.local',
      rol: RolEfectivo.LOGISTICO,
    });
  });

  it('rechaza credenciales incorrectas', async () => {
    repository.buscarPorCorreo.mockResolvedValue(usuarioBase);

    await expect(
      useCase.execute({
        email: 'ana@rutas.local',
        password: 'otra',
      }),
    ).rejects.toBeInstanceOf(CredencialesInvalidasError);
  });

  it('rechaza un correo inexistente', async () => {
    repository.buscarPorCorreo.mockResolvedValue(null);

    await expect(
      useCase.execute({
        email: 'nadie@rutas.local',
        password: 'x',
      }),
    ).rejects.toBeInstanceOf(CredencialesInvalidasError);
  });

  it('rechaza un usuario dado de baja', async () => {
    repository.buscarPorCorreo.mockResolvedValue({
      ...usuarioBase,
      eliminadoEn: new Date('2026-12-12T00:00:00Z'),
    });

    await expect(
      useCase.execute({
        email: 'ana@rutas.local',
        password: 'Secreta123',
      }),
    ).rejects.toBeInstanceOf(CredencialesInvalidasError);
  });

  it('migra una contraseña en texto plano a hash en el login', async () => {
    repository.buscarPorCorreo.mockResolvedValue({
      ...usuarioBase,
      password: 'Secreta123',
    });
    hasher.verify.mockResolvedValue(true);
    hasher.needsRehash.mockReturnValue(true);

    await useCase.execute({
      email: 'ana@rutas.local',
      password: 'Secreta123',
    });

    expect(repository.actualizarPassword).toHaveBeenCalledWith(
      1,
      'hash:Secreta123',
    );
  });
});
