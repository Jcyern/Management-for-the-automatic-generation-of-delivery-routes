/**
 * Unit tests for the `flotasService`.
 *
 * Verifies the HTTP contract (paths, methods and payloads) and that
 * backend error messages are propagated through `ApiError`.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { flotasService } from './flotasService';
import type { Flota } from '../types/flota';

const flota: Flota = {
  id: 1,
  nombre: 'Flota Norte',
  vehiculos: [{ id: 10, capacidad: 500, flotaID: 1 }],
  repartidores: [{ idUser: 7, nombre: 'Ana', edad: 30, idFlota: 1 }],
};

function okResponse(data: unknown) {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify(data),
  };
}

describe('flotasService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('should list fleets with GET /flota', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([flota]));
    vi.stubGlobal('fetch', fetchMock);

    const result = await flotasService.getAll();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain('/flota');
    expect(result).toEqual([flota]);
  });

  it('should create a fleet with POST /flota and the nombre payload', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(okResponse({ id: 2, nombre: 'Flota Sur' }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await flotasService.create({ nombre: 'Flota Sur' });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/flota');
    expect(options.method).toBe('POST');
    expect(options.body).toBe(JSON.stringify({ nombre: 'Flota Sur' }));
    expect((options.headers as Headers).get('Content-Type')).toBe(
      'application/json',
    );
    expect(result).toEqual({ id: 2, nombre: 'Flota Sur' });
  });

  it('should update a fleet with PUT /flota/:id', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(okResponse({ id: 3, nombre: 'Renombrada' }));
    vi.stubGlobal('fetch', fetchMock);

    await flotasService.update(3, { nombre: 'Renombrada' });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/flota/3');
    expect(options.method).toBe('PUT');
    expect(options.body).toBe(JSON.stringify({ nombre: 'Renombrada' }));
  });

  it('should delete a fleet with DELETE /flota/:id', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(okResponse({ id: 4, nombre: 'Vieja' }));
    vi.stubGlobal('fetch', fetchMock);

    await flotasService.remove(4);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/flota/4');
    expect(options.method).toBe('DELETE');
  });

  it('should propagate the backend error message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({ message: 'Ya existe una flota con el nombre Norte' }),
      }),
    );

    await expect(flotasService.create({ nombre: 'Norte' })).rejects.toThrow(
      'Ya existe una flota con el nombre Norte',
    );
  });
});
