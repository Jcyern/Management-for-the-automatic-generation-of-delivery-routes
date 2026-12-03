/**
 * Unit tests for the `rutasService` HTTP contract.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { rutasService } from './rutasService';

const fechaRealizacion = '2026-12-03T10:00:00.000Z';

function okResponse(data: unknown) {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify(data),
  };
}

describe('rutasService.generateRuta', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('envía el idVehiculo en el POST /ruta', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ id: 7 }));
    vi.stubGlobal('fetch', fetchMock);

    await rutasService.generateRuta(['1', '2'], fechaRealizacion, 5, 3);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/ruta');
    expect(options.method).toBe('POST');
    expect(options.body).toBe(
      JSON.stringify({
        pedidosIds: [1, 2],
        fechaRealizacion,
        idLogistico: 5,
        idVehiculo: 3,
      }),
    );
  });

  it('no llama al backend si no hay pedidos seleccionados', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      rutasService.generateRuta([], fechaRealizacion, 5, 3),
    ).rejects.toThrow('No hay pedidos seleccionados para generar la ruta');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('propaga el mensaje de error del backend', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          message: 'La ruta supera la capacidad del vehículo',
        }),
      }),
    );

    await expect(
      rutasService.generateRuta(['1'], fechaRealizacion, 5, 3),
    ).rejects.toThrow('La ruta supera la capacidad del vehículo');
  });
});
