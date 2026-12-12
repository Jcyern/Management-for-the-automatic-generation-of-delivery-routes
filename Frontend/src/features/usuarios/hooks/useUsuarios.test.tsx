import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usuariosService } from '../services/usuariosService';
import type { UsuarioAdmin } from '../types/usuario';
import { useUsuarios } from './useUsuarios';

vi.mock('../services/usuariosService', () => ({
  usuariosService: {
    getAll: vi.fn(),
  },
}));

const usuarios: UsuarioAdmin[] = [
  {
    id: 1,
    correo: 'admin@rutas.local',
    nombre: 'Admin',
    rol: 'administrador',
    activo: true,
    coordinador: null,
    repartidor: null,
  },
];

describe('useUsuarios', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.mocked(usuariosService.getAll).mockResolvedValue(usuarios);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('carga los usuarios al montar', async () => {
    const { result } = renderHook(() => useUsuarios());

    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      await Promise.resolve();
    });

    expect(usuariosService.getAll).toHaveBeenCalledTimes(1);
    expect(result.current.usuarios).toEqual(usuarios);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('refresca la presencia en silencio cada 30 segundos', async () => {
    const { result } = renderHook(() => useUsuarios());

    await act(async () => {
      await Promise.resolve();
    });
    expect(usuariosService.getAll).toHaveBeenCalledTimes(1);

    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(usuariosService.getAll).toHaveBeenCalledTimes(2);
    expect(result.current.isLoading).toBe(false);
  });
});
