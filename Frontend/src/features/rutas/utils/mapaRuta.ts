import type {
  RutaCentroResumen,
  RutaParada,
  RutaPedidoDetalle,
} from '../types/ruta';

/**
 * A point that will be drawn on the route map.
 *
 * It represents either the distribution center (route origin) or one stop.
 * When a stop has several orders, `lat`/`lng` hold the centroid of their
 * coordinates so the stop keeps a single position and a single order number.
 */
export interface PuntoRuta {
  /** Stable identifier used as React key. */
  key: string;
  /** Execution order: 0 for the center, `parada.orden` for stops. */
  orden: number;
  /** Latitude used to place the marker. */
  lat: number;
  /** Longitude used to place the marker. */
  lng: number;
  /** Whether this point is the distribution center. */
  esCentro: boolean;
  /** Distance from the previous stop, in kilometers. */
  distanciaKm: number | null;
  /** Estimated time from the previous stop, in minutes. */
  tiempoMin: number | null;
  /** Orders associated with the stop (empty for the center). */
  pedidos: RutaPedidoDetalle[];
}

/**
 * Builds the ordered list of points that the route map must draw.
 *
 * Stops are sorted by `parada.orden`. Stops without coordinates are skipped.
 * When a stop has more than one order, the marker is placed at the centroid
 * of the orders that do have coordinates. The center is prepended as the
 * route origin when it has coordinates.
 *
 * @param paradas Route stops.
 * @param centro Distribution center (route origin). Optional.
 * @returns Points in execution order.
 */
export function construirPuntosRuta(
  paradas: RutaParada[],
  centro?: RutaCentroResumen | null,
): PuntoRuta[] {
  const puntos: PuntoRuta[] = [];

  if (centro && centro.latitud != null && centro.longitud != null) {
    puntos.push({
      key: 'centro',
      orden: 0,
      lat: centro.latitud,
      lng: centro.longitud,
      esCentro: true,
      distanciaKm: null,
      tiempoMin: null,
      pedidos: [],
    });
  }

  const ordenadas = [...paradas].sort((a, b) => a.orden - b.orden);

  for (const parada of ordenadas) {
    const conCoords = parada.pedidoAsociados.filter(
      (pedido) => pedido.latitud != null && pedido.longitud != null,
    );
    if (conCoords.length === 0) continue;

    const lat =
      conCoords.reduce((total, pedido) => total + (pedido.latitud as number), 0) /
      conCoords.length;
    const lng =
      conCoords.reduce(
        (total, pedido) => total + (pedido.longitud as number),
        0,
      ) / conCoords.length;

    puntos.push({
      key: `parada-${parada.id}`,
      orden: parada.orden,
      lat,
      lng,
      esCentro: false,
      distanciaKm: parada.distanciaDesdeAnteriorKm,
      tiempoMin: parada.tiempoEstimadoMin,
      pedidos: parada.pedidoAsociados,
    });
  }

  return puntos;
}
