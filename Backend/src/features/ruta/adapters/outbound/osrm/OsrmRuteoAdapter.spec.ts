import type { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OsrmRuteoAdapter } from './OsrmRuteoAdapter.js';

const VALORES: Record<string, string> = {
  OSRM_BASE_URL: 'https://osrm.test',
  OSRM_PROFILE: 'driving',
  OSRM_TIMEOUT_MS: '1000',
};

function crearConfig(overrides: Record<string, string> = {}): ConfigService {
  const valores = { ...VALORES, ...overrides };
  return {
    get: (clave: string) => valores[clave],
  } as unknown as ConfigService;
}

function respuestaJson(datos: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : 'Bad Request',
    json: async () => datos,
  } as Response;
}

describe('OsrmRuteoAdapter', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('traduce /trip a orden, tramos y geometría', async () => {
    fetchMock.mockResolvedValue(
      respuestaJson({
        code: 'Ok',
        waypoints: [
          { waypoint_index: 0 },
          { waypoint_index: 2 },
          { waypoint_index: 1 },
        ],
        trips: [
          {
            distance: 8621.5,
            duration: 819.9,
            legs: [
              { distance: 2924.6, duration: 289.8 },
              { distance: 5696.9, duration: 530.1 },
            ],
            geometry: {
              type: 'LineString',
              coordinates: [
                [-82.38, 23.13],
                [-82.36, 23.12],
              ],
            },
          },
        ],
      }),
    );

    const adapter = new OsrmRuteoAdapter(crearConfig());
    const plan = await adapter.optimizarRuta([
      { latitud: 23.13, longitud: -82.38 },
      { latitud: 23.14, longitud: -82.4 },
      { latitud: 23.12, longitud: -82.36 },
    ]);

    expect(plan.orden).toEqual([1, 0]);
    expect(plan.tramos).toEqual([
      { distanciaKm: 2.925, tiempoMin: 5 },
      { distanciaKm: 5.697, tiempoMin: 9 },
    ]);
    expect(plan.geometria).toEqual([
      [23.13, -82.38],
      [23.12, -82.36],
    ]);
    expect(plan.distanciaTotalKm).toBe(8.622);
    expect(plan.tiempoTotalMin).toBe(14);

    const url = String(fetchMock.mock.calls[0]![0]);
    expect(url).toContain('/trip/v1/driving/');
    expect(url).toContain('source=first');
    expect(url).toContain('roundtrip=false');
  });

  it('prueba destinos fijos cuando /trip abierto no está soportado', async () => {
    fetchMock.mockImplementation(async (entrada: unknown) => {
      const url = new URL(String(entrada));
      if (!url.searchParams.has('destination')) {
        return respuestaJson(
          {
            code: 'NotImplemented',
            message: 'This request is not supported',
          },
          400,
        );
      }

      const ultima = url.pathname.split('/').at(-1)!.split(';').at(-1)!;
      const terminaEnPrimerPedido = ultima === '-82.4,23.14';
      const duracion = terminaEnPrimerPedido ? 500 : 1000;
      const distancia = terminaEnPrimerPedido ? 5000 : 10000;
      const overview = url.searchParams.get('overview');

      return respuestaJson({
        code: 'Ok',
        waypoints: [
          { waypoint_index: 0 },
          { waypoint_index: 1 },
          { waypoint_index: 2 },
        ],
        trips: [
          {
            distance: distancia,
            duration: duracion,
            legs: [
              { distance: distancia / 2, duration: duracion / 2 },
              { distance: distancia / 2, duration: duracion / 2 },
            ],
            ...(overview === 'full'
              ? {
                  geometry: {
                    type: 'LineString',
                    coordinates: [
                      [-82.38, 23.13],
                      [-82.36, 23.12],
                    ],
                  },
                }
              : {}),
          },
        ],
      });
    });

    const adapter = new OsrmRuteoAdapter(crearConfig());
    const plan = await adapter.optimizarRuta([
      { latitud: 23.13, longitud: -82.38 },
      { latitud: 23.14, longitud: -82.4 },
      { latitud: 23.12, longitud: -82.36 },
    ]);

    expect(plan.orden).toEqual([1, 0]);
    expect(plan.geometria).toEqual([
      [23.13, -82.38],
      [23.12, -82.36],
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(
      urls.filter((url) => url.includes('destination=last')),
    ).toHaveLength(3);
  });

  it('no prueba destinos fijos ante un error distinto de NotImplemented', async () => {
    fetchMock.mockResolvedValue(
      respuestaJson({ code: 'NoRoute', message: 'Impossible route' }),
    );

    const adapter = new OsrmRuteoAdapter(crearConfig());

    await expect(
      adapter.optimizarRuta([
        { latitud: 23.13, longitud: -82.38 },
        { latitud: 23.14, longitud: -82.4 },
      ]),
    ).rejects.toThrow('OSRM no pudo calcular la ruta: Impossible route');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('usa /route para dibujar un orden fijo', async () => {
    fetchMock.mockResolvedValue(
      respuestaJson({
        code: 'Ok',
        routes: [
          {
            geometry: {
              type: 'LineString',
              coordinates: [
                [-82.38, 23.13],
                [-82.4, 23.14],
              ],
            },
          },
        ],
      }),
    );

    const adapter = new OsrmRuteoAdapter(crearConfig());
    const geometria = await adapter.geometriaRuta([
      { latitud: 23.13, longitud: -82.38 },
      { latitud: 23.14, longitud: -82.4 },
    ]);

    expect(geometria).toEqual([
      [23.13, -82.38],
      [23.14, -82.4],
    ]);
    expect(String(fetchMock.mock.calls[0]![0])).toContain('/route/v1/driving/');
  });

  it('lanza un error cuando OSRM no responde Ok', async () => {
    fetchMock.mockResolvedValue(
      respuestaJson({ code: 'NoRoute', message: 'Impossible route' }),
    );

    const adapter = new OsrmRuteoAdapter(crearConfig());

    await expect(
      adapter.geometriaRuta([
        { latitud: 23.13, longitud: -82.38 },
        { latitud: 23.14, longitud: -82.4 },
      ]),
    ).rejects.toThrow('OSRM no pudo calcular la ruta: Impossible route');
  });

  it('no llama a OSRM cuando el ruteo está deshabilitado', async () => {
    const adapter = new OsrmRuteoAdapter(
      crearConfig({ OSRM_ENABLED: 'false' }),
    );

    await expect(
      adapter.optimizarRuta([{ latitud: 23.13, longitud: -82.38 }]),
    ).rejects.toThrow('OSRM_ENABLED=false');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('devuelve un plan trivial con un único punto sin llamar a OSRM', async () => {
    const adapter = new OsrmRuteoAdapter(crearConfig());

    await expect(
      adapter.optimizarRuta([{ latitud: 23.13, longitud: -82.38 }]),
    ).resolves.toEqual({
      orden: [],
      tramos: [],
      geometria: [[23.13, -82.38]],
      distanciaTotalKm: 0,
      tiempoTotalMin: 0,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
