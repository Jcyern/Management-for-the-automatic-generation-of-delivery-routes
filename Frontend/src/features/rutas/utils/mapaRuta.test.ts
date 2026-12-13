import { describe, expect, it } from 'vitest';
import { construirPuntosRuta } from './mapaRuta';
import type { RutaParada, RutaPedidoDetalle } from '../types/ruta';

function crearPedido(
  id: number,
  latitud: number | null,
  longitud: number | null,
): RutaPedidoDetalle {
  return {
    id,
    destinatario: `Destinatario ${id}`,
    direccion: `Dirección ${id}`,
    prioridad: 'Media',
    tipoEntrega: 'Paqueteria',
    estado: 'Pendiente',
    fechaPrevista: '2026-12-07T12:00:00.000Z',
    fechaEntrega: null,
    idZona: 1,
    idCentro: 1,
    idCoordinador: 1,
    latitud,
    longitud,
  };
}

function crearParada(
  id: number,
  orden: number,
  pedidos: RutaPedidoDetalle[],
): RutaParada {
  return {
    id,
    orden,
    estadoEjecucion: null,
    observacionEntrega: null,
    distanciaDesdeAnteriorKm: 1.5,
    tiempoEstimadoMin: 4,
    pedidoAsociados: pedidos,
  };
}

describe('construirPuntosRuta', () => {
  it('ordena las paradas por orden y antepone el centro como origen', () => {
    const paradas = [
      crearParada(2, 2, [crearPedido(20, 4.7, -74.1)]),
      crearParada(1, 1, [crearPedido(10, 4.6, -74.0)]),
    ];

    const puntos = construirPuntosRuta(paradas, {
      id: 1,
      nombre: 'Centro',
      latitud: 4.5,
      longitud: -73.9,
    });

    expect(puntos.map((punto) => punto.orden)).toEqual([0, 1, 2]);
    expect(puntos[0]).toMatchObject({ esCentro: true, lat: 4.5, lng: -73.9 });
    expect(puntos[1]).toMatchObject({ esCentro: false, lat: 4.6, lng: -74.0 });
    expect(puntos[2]).toMatchObject({ esCentro: false, lat: 4.7, lng: -74.1 });
  });

  it('omite las paradas cuyos pedidos no tienen coordenadas', () => {
    const paradas = [
      crearParada(1, 1, [crearPedido(10, null, null)]),
      crearParada(2, 2, [crearPedido(20, 4.6, -74.0)]),
    ];

    const puntos = construirPuntosRuta(paradas);

    expect(puntos).toHaveLength(1);
    expect(puntos[0].orden).toBe(2);
  });

  it('usa el centroide cuando una parada tiene varios pedidos', () => {
    const paradas = [
      crearParada(1, 1, [
        crearPedido(10, 4.0, -74.0),
        crearPedido(11, 6.0, -72.0),
      ]),
    ];

    const puntos = construirPuntosRuta(paradas);

    expect(puntos).toHaveLength(1);
    expect(puntos[0].lat).toBeCloseTo(5.0);
    expect(puntos[0].lng).toBeCloseTo(-73.0);
    expect(puntos[0].pedidos).toHaveLength(2);
  });

  it('no agrega el centro cuando no tiene coordenadas', () => {
    const paradas = [crearParada(1, 1, [crearPedido(10, 4.6, -74.0)])];

    const puntos = construirPuntosRuta(paradas, {
      id: 1,
      nombre: 'Centro',
      latitud: null,
      longitud: null,
    });

    expect(puntos).toHaveLength(1);
    expect(puntos[0].esCentro).toBe(false);
  });
});
