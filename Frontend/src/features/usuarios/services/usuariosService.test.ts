/**
 * Unit tests for the `usuariosService`.
 *
 * Verifies the administrative list mapping and the payload sent to the
 * existing registration endpoint for each role family.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usuariosService } from './usuariosService';

function okResponse(data: unknown) {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify(data),
  };
}

describe('usuariosService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('maps the administrative user list to the frontend shape', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      okResponse([
        {
          id: 1,
          correo: 'admin@rutas.local',
          nombre: 'Admin',
          rolEfectivo: 'ADMINISTRADOR',
          activo: true,
          coordinador: {
            especialidad: 'ADMINISTRADOR',
            centrosCrearRuta: [{ id: 1, nombre: 'Centro Norte' }],
            centrosValidarRuta: [],
          },
          repartidor: null,
        },
        {
          id: 2,
          correo: 'rep@rutas.local',
          nombre: 'Rep',
          rolEfectivo: 'REPARTIDOR',
          activo: true,
          coordinador: null,
          repartidor: {
            edad: 30,
            flota: { id: 4, nombre: 'Flota Sur' },
            centros: [{ id: 2, nombre: 'Centro Sur' }],
          },
        },
      ]),
    );
    vi.stubGlobal('fetch', fetchMock);

    const usuarios = await usuariosService.getAll();

    expect(fetchMock.mock.calls[0][0]).toContain('/usuario');
    expect(usuarios[0].rol).toBe('administrador');
    expect(usuarios[1].rol).toBe('repartidor');
    expect(usuarios[1].repartidor?.flota.nombre).toBe('Flota Sur');
  });

  it('creates a driver with POST /auth/register and profile fields', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      okResponse({
        id: 5,
        correo: 'rep@rutas.local',
        nombre: 'Rep',
        rol: 'REPARTIDOR',
        rolEfectivo: 'REPARTIDOR',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await usuariosService.create({
      nombre: 'Rep',
      email: 'rep@rutas.local',
      password: 'Secreta123',
      rol: 'repartidor',
      edad: 30,
      idFlota: 4,
      centrosIds: [2],
    });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/auth/register');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({
      nombre: 'Rep',
      email: 'rep@rutas.local',
      password: 'Secreta123',
      rol: 'REPARTIDOR',
      edad: 30,
      idFlota: 4,
      centrosIds: [2],
    });
  });

  it('creates a coordinator with centers for creating and validating routes', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      okResponse({
        id: 6,
        correo: 'supervisor@rutas.local',
        nombre: 'Supervisor',
        rol: 'COORDINADOR',
        rolEfectivo: 'SUPERVISOR',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await usuariosService.create({
      nombre: 'Supervisor',
      email: 'supervisor@rutas.local',
      password: 'Secreta123',
      rol: 'supervisor',
      centrosCrearIds: [1],
      centrosValidarIds: [1, 2],
    });

    const [, options] = fetchMock.mock.calls[0];
    expect(JSON.parse(options.body)).toEqual({
      nombre: 'Supervisor',
      email: 'supervisor@rutas.local',
      password: 'Secreta123',
      rol: 'SUPERVISOR',
      centrosCrearIds: [1],
      centrosValidarIds: [1, 2],
    });
  });

  it('propagates backend creation errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({ message: 'El correo ya está registrado' }),
      }),
    );

    await expect(
      usuariosService.create({
        nombre: 'Rep',
        email: 'rep@rutas.local',
        password: 'Secreta123',
        rol: 'repartidor',
        edad: 30,
        idFlota: 4,
        centrosIds: [],
      }),
    ).rejects.toThrow('El correo ya está registrado');
  });

  it('sends DELETE /usuario/:id to remove a user', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      text: async () => '',
    });
    vi.stubGlobal('fetch', fetchMock);

    await usuariosService.remove(7);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/usuario/7');
    expect(options.method).toBe('DELETE');
  });

  it('propagates backend deletion errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          message: 'No se puede eliminar el usuario porque tiene rutas activas',
        }),
      }),
    );

    await expect(usuariosService.remove(7)).rejects.toThrow(
      'tiene rutas activas',
    );
  });
});
