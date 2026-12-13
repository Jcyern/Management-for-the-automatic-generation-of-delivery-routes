import { describe, expect, it, vi } from 'vitest';
import {
  RecursoNoEncontrado,
  ReglaDeNegocioViolada,
} from '../../../../shared/domain/DomainError.js';
import type { PresenciaUsuarioPort } from '../ports/PresenciaUsuarioPort.js';
import type {
  UsuarioAdminDatos,
  UsuarioRepositoryPort,
} from '../ports/UsuarioRepositoryPort.js';
import { EliminarUsuarioUseCase } from './EliminarUsuarioUseCase.js';

const usuario: UsuarioAdminDatos = {
  id: 7,
  correo: 'usuario@rutas.local',
  nombre: 'Usuario',
  rol: 'REPARTIDOR',
  coordinador: null,
  repartidor: {
    edad: 30,
    flota: { id: 2, nombre: 'Flota Norte' },
    centros: [],
  },
};

function crearRepositorio(
  overrides: Partial<UsuarioRepositoryPort> = {},
): UsuarioRepositoryPort {
  return {
    listar: vi.fn(),
    buscarPorId: vi.fn().mockResolvedValue(usuario),
    marcarEliminado: vi.fn().mockResolvedValue(undefined),
    tieneTrabajoActivo: vi.fn().mockResolvedValue(false),
    ...overrides,
  } as unknown as UsuarioRepositoryPort;
}

function crearPresencia(): PresenciaUsuarioPort {
  return {
    estanEnLinea: vi.fn().mockResolvedValue(new Set()),
    revocar: vi.fn().mockResolvedValue(undefined),
  } as unknown as PresenciaUsuarioPort;
}

describe('EliminarUsuarioUseCase', () => {
  it('marca el usuario como eliminado y revoca su sesión', async () => {
    const repositorio = crearRepositorio();
    const presencia = crearPresencia();
    const caso = new EliminarUsuarioUseCase(repositorio, presencia);

    await caso.execute(7, 1);

    expect(repositorio.marcarEliminado).toHaveBeenCalledWith(7);
    expect(presencia.revocar).toHaveBeenCalledWith(7);
  });

  it('impide que un administrador elimine su propia cuenta', async () => {
    const repositorio = crearRepositorio();
    const presencia = crearPresencia();
    const caso = new EliminarUsuarioUseCase(repositorio, presencia);

    await expect(caso.execute(7, 7)).rejects.toBeInstanceOf(
      ReglaDeNegocioViolada,
    );
    expect(repositorio.marcarEliminado).not.toHaveBeenCalled();
    expect(presencia.revocar).not.toHaveBeenCalled();
  });

  it('devuelve no encontrado cuando el usuario no existe', async () => {
    const repositorio = crearRepositorio({
      buscarPorId: vi.fn().mockResolvedValue(null),
    });
    const caso = new EliminarUsuarioUseCase(repositorio, crearPresencia());

    await expect(caso.execute(99, 1)).rejects.toBeInstanceOf(
      RecursoNoEncontrado,
    );
    expect(repositorio.marcarEliminado).not.toHaveBeenCalled();
  });

  it('bloquea la baja cuando el usuario tiene trabajo activo', async () => {
    const repositorio = crearRepositorio({
      tieneTrabajoActivo: vi.fn().mockResolvedValue(true),
    });
    const presencia = crearPresencia();
    const caso = new EliminarUsuarioUseCase(repositorio, presencia);

    await expect(caso.execute(7, 1)).rejects.toBeInstanceOf(
      ReglaDeNegocioViolada,
    );
    expect(repositorio.marcarEliminado).not.toHaveBeenCalled();
    expect(presencia.revocar).not.toHaveBeenCalled();
  });
});
