/**
 * Unit tests for the `vehiculosService`.
 *
 * Verifies the HTTP contract (paths, methods and payloads) and that
 * backend error messages are propagated through `ApiError`.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { vehiculosService } from './vehiculosService';
import type { Vehiculo } from '../types/vehiculo';

const vehiculo: Vehiculo = {
  id: 1,
  capacidad: 850,
  flota: { id: 2, nombre: 'Flota Norte' },
};

function okResponse(data: unknown) {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify(data),
  };
}

describe('vehiculosService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('should list vehicles with GET /vehiculo', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([vehiculo]));
    vi.stubGlobal('fetch', fetchMock);

    const result = await vehiculosService.getAll();

    expect(fetchMock.mock.calls[0][0]).toContain('/vehiculo');
    expect(result).toEqual([vehiculo]);
  });

  it('should create a vehicle with POST /vehiculo', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(okResponse({ id: 3, capacidad: 500, idFlota: 2 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await vehiculosService.create({
      capacidad: 500,
      idFlota: 2,
    });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/vehiculo');
    expect(options.method).toBe('POST');
    expect(options.body).toBe(
      JSON.stringify({ capacidad: 500, idFlota: 2 }),
    );
    expect(result).toEqual({ id: 3, capacidad: 500, idFlota: 2 });
  });

  it('should update a vehicle with PUT /vehiculo/:id', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(okResponse({ id: 3, capacidad: 600, idFlota: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    await vehiculosService.update(3, { capacidad: 600, idFlota: 1 });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/vehiculo/3');
    expect(options.method).toBe('PUT');
    expect(options.body).toBe(
      JSON.stringify({ capacidad: 600, idFlota: 1 }),
    );
  });

  it('should delete a vehicle with DELETE /vehiculo/:id', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(okResponse({ id: 4, capacidad: 300, idFlota: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    await vehiculosService.remove(4);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/vehiculo/4');
    expect(options.method).toBe('DELETE');
  });

  it('should propagate the backend error message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        json: async () => ({
          message:
            'No se puede eliminar el vehículo porque tiene rutas realizadas asociadas.',
        }),
      }),
    );

    await expect(vehiculosService.remove(1)).rejects.toThrow(
      'No se puede eliminar el vehículo porque tiene rutas realizadas asociadas.',
    );
  });
});
