/**
 * Unit tests for the `repartidoresService`.
 *
 * Verifies that listing and reassignment use the expected endpoints
 * and payloads.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { repartidoresService } from './repartidoresService';
import type { RepartidorResumen } from '../types/flota';

const repartidor: RepartidorResumen = {
  idUser: 7,
  nombre: 'Ana',
  edad: 30,
  flota: { id: 1, nombre: 'Flota Norte' },
  centros: [],
};

function okResponse(data: unknown) {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify(data),
  };
}

describe('repartidoresService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('should list drivers with GET /repartidor', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([repartidor]));
    vi.stubGlobal('fetch', fetchMock);

    const result = await repartidoresService.getAll();

    expect(fetchMock.mock.calls[0][0]).toContain('/repartidor');
    expect(result).toEqual([repartidor]);
  });

  it('should reassign a driver with PUT /repartidor/:idUser { idFlota }', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      okResponse({ idUser: 7, nombre: 'Ana', edad: 30, idFlota: 2 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await repartidoresService.reasignarFlota(7, 2);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/repartidor/7');
    expect(options.method).toBe('PUT');
    expect(options.body).toBe(JSON.stringify({ idFlota: 2 }));
  });
});
