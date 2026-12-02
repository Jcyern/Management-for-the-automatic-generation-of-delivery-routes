import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CorreoYaRegistradoError,
  DatosRegistroInvalidosError,
} from '../../domain/AuthErrors.js';
import { RolEfectivo } from '../../domain/RolEfectivo.js';
import type { AuthRepositoryPort } from '../ports/AuthRepositoryPort.js';
import type { PasswordHasherPort } from '../ports/PasswordHasherPort.js';
import { RegisterUseCase } from './RegisterUseCase.js';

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

describe('RegisterUseCase', () => {
  let useCase: RegisterUseCase;

  beforeEach(() => {
    vi.clearAllMocks();
    hasher.hash.mockImplementation(async (plain: string) => `hash:${plain}`);
    repository.buscarPorCorreo.mockResolvedValue(null);
    repository.registrarUsuario.mockResolvedValue({
      id: 7,
      correo: 'nuevo@rutas.local',
      nombre: 'Nuevo',
      rol: 'REPARTIDOR',
    });

    useCase = new RegisterUseCase(
      repository as unknown as AuthRepositoryPort,
      hasher as unknown as PasswordHasherPort,
    );
  });

  it('registra un repartidor con hash y datos de perfil', async () => {
    const resultado = await useCase.execute({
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
    expect(repository.registrarUsuario).toHaveBeenCalledWith({
      tipo: 'REPARTIDOR',
      correo: 'rep@rutas.local',
      password: 'hash:Secreta123',
      nombre: 'Rep',
      edad: 30,
      idFlota: 2,
      centrosIds: [1],
    });
  });

  it('registra un administrador con su especialidad y centros', async () => {
    repository.registrarUsuario.mockResolvedValue({
      id: 9,
      correo: 'admin@rutas.local',
      nombre: 'Admin',
      rol: 'COORDINADOR',
    });

    const resultado = await useCase.execute({
      email: 'admin@rutas.local',
      password: 'Secreta123',
      nombre: 'Admin',
      rol: RolEfectivo.ADMINISTRADOR,
      centrosCrearIds: [1],
      centrosValidarIds: [1],
    });

    expect(resultado.rolEfectivo).toBe(RolEfectivo.ADMINISTRADOR);
    expect(repository.registrarUsuario).toHaveBeenCalledWith({
      tipo: 'COORDINADOR',
      correo: 'admin@rutas.local',
      password: 'hash:Secreta123',
      nombre: 'Admin',
      especialidad: 'ADMINISTRADOR',
      rolEfectivo: RolEfectivo.ADMINISTRADOR,
      centrosCrearIds: [1],
      centrosValidarIds: [1],
    });
  });

  it('rechaza un correo duplicado', async () => {
    repository.buscarPorCorreo.mockResolvedValue({
      id: 1,
      correo: 'ana@rutas.local',
      password: 'hash',
      nombre: 'Ana',
      rol: 'COORDINADOR',
      coordinador: null,
      repartidor: null,
    });

    await expect(
      useCase.execute({
        email: 'ana@rutas.local',
        password: 'Secreta123',
        nombre: 'Ana',
        rol: RolEfectivo.LOGISTICO,
      }),
    ).rejects.toBeInstanceOf(CorreoYaRegistradoError);
  });

  it('exige edad e idFlota para repartidores', async () => {
    await expect(
      useCase.execute({
        email: 'rep@rutas.local',
        password: 'Secreta123',
        nombre: 'Rep',
        rol: RolEfectivo.REPARTIDOR,
      }),
    ).rejects.toBeInstanceOf(DatosRegistroInvalidosError);

    await expect(
      useCase.execute({
        email: 'rep@rutas.local',
        password: 'Secreta123',
        nombre: 'Rep',
        rol: RolEfectivo.REPARTIDOR,
        edad: 30,
      }),
    ).rejects.toBeInstanceOf(DatosRegistroInvalidosError);
  });
});
