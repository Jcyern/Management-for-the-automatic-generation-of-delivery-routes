import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RutaDetalleReadModel } from '../../domain/ruta.types.js';
import { ObtenerGeometriaRutaUseCase } from './ObtenerGeometriaRutaUseCase.js';

const repo = vi.hoisted(() => ({ buscarPorId: vi.fn() }));
const ruteo = vi.hoisted(() => ({
  optimizarRuta: vi.fn(),
  geometriaRuta: vi.fn(),
}));

function crearRuta(
  overrides: Partial<RutaDetalleReadModel> = {},
): RutaDetalleReadModel {
  return {
    id: 7,
    estado: 'Pendiente',
    fechaRealizacion: new Date('2026-12-07T12:00:00.000Z'),
    proporcionPedidosTipoEntrega: 100,
    cantidadTotalPedidos: 2,
    idLogistico: 1,
    idReporte: null,
    zonasCubiertas: [
      {
        id: 1,
        centros: [{ id: 10, nombre: 'Centro', latitud: 23.1, longitud: -82.3 }],
      },
    ],
    paradas: [
      {
        id: 2,
        orden: 2,
        pedidoAsociados: [
          { id: 20, idCentro: 10, latitud: 23.2, longitud: -82.2 },
        ],
      },
      {
        id: 1,
        orden: 1,
        pedidoAsociados: [
          { id: 10, idCentro: 10, latitud: 23.15, longitud: -82.25 },
        ],
      },
    ],
    ...overrides,
  } as unknown as RutaDetalleReadModel;
}

describe('ObtenerGeometriaRutaUseCase', () => {
  let caso: ObtenerGeometriaRutaUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    caso = new ObtenerGeometriaRutaUseCase(repo as any, ruteo as any);
    ruteo.geometriaRuta.mockResolvedValue([
      [23.1, -82.3],
      [23.15, -82.25],
      [23.2, -82.2],
    ]);
  });

  it('pide la geometría con el centro y las paradas en orden', async () => {
    repo.buscarPorId.mockResolvedValue(crearRuta());

    await expect(caso.execute(7)).resolves.toEqual({
      geometria: [
        [23.1, -82.3],
        [23.15, -82.25],
        [23.2, -82.2],
      ],
    });

    expect(ruteo.geometriaRuta).toHaveBeenCalledWith([
      { latitud: 23.1, longitud: -82.3 },
      { latitud: 23.15, longitud: -82.25 },
      { latitud: 23.2, longitud: -82.2 },
    ]);
  });

  it('cachea la geometría por ruta y coordenadas', async () => {
    repo.buscarPorId.mockResolvedValue(crearRuta());

    await caso.execute(7);
    await caso.execute(7);

    expect(ruteo.geometriaRuta).toHaveBeenCalledTimes(1);
  });

  it('usa el centroide cuando una parada tiene varios pedidos', async () => {
    repo.buscarPorId.mockResolvedValue(
      crearRuta({
        paradas: [
          {
            id: 1,
            orden: 1,
            pedidoAsociados: [
              { id: 10, idCentro: 10, latitud: 23.0, longitud: -82.0 },
              { id: 11, idCentro: 10, latitud: 23.2, longitud: -82.4 },
            ],
          },
        ],
      }),
    );

    await caso.execute(7);

    const puntos = ruteo.geometriaRuta.mock.calls[0]![0] as Array<{
      latitud: number;
      longitud: number;
    }>;
    expect(puntos[1]!.latitud).toBeCloseTo(23.1);
    expect(puntos[1]!.longitud).toBeCloseTo(-82.2);
  });

  it('lanza NotFound si la ruta no existe', async () => {
    repo.buscarPorId.mockResolvedValue(null);

    await expect(caso.execute(99)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('devuelve una geometría vacía si la ruta no tiene coordenadas', async () => {
    repo.buscarPorId.mockResolvedValue(
      crearRuta({ zonasCubiertas: [], paradas: [] }),
    );

    await expect(caso.execute(7)).resolves.toEqual({ geometria: [] });
    expect(ruteo.geometriaRuta).not.toHaveBeenCalled();
  });
});
