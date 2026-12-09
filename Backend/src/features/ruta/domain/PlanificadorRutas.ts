import { haversineKm, tiempoEstimadoMin } from '../../../geo/geo.utils.js';
import type {
  CoordenadasRuta,
  CostoZonas,
  CriterioPlanificacion,
  ParadaPlan,
  PedidoGeneracion,
} from './ruta.types.js';

interface Tramo {
  costo: number;
  distanciaKm: number;
  tiempoMin: number;
}

export type MapaCostosZonas = Map<string, Tramo>;

interface PuntoActual {
  coords: CoordenadasRuta;
  idZona: number | null;
  esCentro: boolean;
}

/** Indexa los costos inter-zona en un mapa simétrico para consulta O(1). */
export function construirMapaCostos(
  costos: readonly CostoZonas[],
): MapaCostosZonas {
  const mapa: MapaCostosZonas = new Map();
  for (const c of costos) {
    const valor: Tramo = {
      costo: c.costo,
      distanciaKm: c.distanciaKm,
      tiempoMin: c.tiempoMin,
    };
    mapa.set(`${c.origen}-${c.destino}`, valor);
    mapa.set(`${c.destino}-${c.origen}`, valor);
  }
  return mapa;
}

/**
 * Calcula el costo y las métricas de un tramo hacia un pedido.
 * Usa Haversine desde el centro o dentro de la misma zona; entre zonas
 * distintas usa el costo del grafo y recurre a Haversine si no hay camino.
 */
function tramoEntre(
  desde: PuntoActual,
  hasta: PedidoGeneracion,
  costosZonas: MapaCostosZonas,
  criterio: CriterioPlanificacion,
): Tramo {
  const hastaCoords: CoordenadasRuta = {
    latitud: hasta.latitud!,
    longitud: hasta.longitud!,
  };
  const usarHaversine =
    desde.esCentro ||
    desde.idZona === null ||
    desde.idZona === hasta.idZona;

  if (usarHaversine) {
    const distanciaKm = haversineKm(desde.coords, hastaCoords);
    const tiempoMin = tiempoEstimadoMin(distanciaKm);
    return {
      costo: criterio === 'distancia' ? distanciaKm : tiempoMin,
      distanciaKm,
      tiempoMin,
    };
  }

  const interZona = costosZonas.get(`${desde.idZona}-${hasta.idZona}`);
  if (interZona) {
    return {
      costo: interZona.costo,
      distanciaKm: interZona.distanciaKm,
      tiempoMin: Math.max(1, Math.round(interZona.tiempoMin)),
    };
  }

  // Política explícita: sin camino inter-zona se usa distancia directa.
  const distanciaKm = haversineKm(desde.coords, hastaCoords);
  const tiempoMin = tiempoEstimadoMin(distanciaKm);
  return {
    costo: criterio === 'distancia' ? distanciaKm : tiempoMin,
    distanciaKm,
    tiempoMin,
  };
}

/**
 * Heurística de vecino más cercano partiendo del centro. Devuelve el plan de
 * paradas con orden y métricas respecto a la ubicación anterior.
 */
export function planificarParadas(input: {
  pedidos: readonly PedidoGeneracion[];
  centro: CoordenadasRuta;
  costosZonas: MapaCostosZonas;
  criterio: CriterioPlanificacion;
}): ParadaPlan[] {
  const restantes = [...input.pedidos];
  const plan: ParadaPlan[] = [];
  let actual: PuntoActual = {
    coords: input.centro,
    idZona: null,
    esCentro: true,
  };
  let orden = 1;

  while (restantes.length > 0) {
    let mejorIdx = 0;
    let mejorTramo = tramoEntre(
      actual,
      restantes[0]!,
      input.costosZonas,
      input.criterio,
    );

    for (let i = 1; i < restantes.length; i++) {
      const tramo = tramoEntre(
        actual,
        restantes[i]!,
        input.costosZonas,
        input.criterio,
      );
      if (tramo.costo < mejorTramo.costo) {
        mejorTramo = tramo;
        mejorIdx = i;
      }
    }

    const elegido = restantes.splice(mejorIdx, 1)[0]!;
    plan.push({
      pedidoId: elegido.id,
      orden,
      distanciaDesdeAnteriorKm:
        Math.round(mejorTramo.distanciaKm * 1000) / 1000,
      tiempoEstimadoMin: mejorTramo.tiempoMin,
    });
    actual = {
      coords: { latitud: elegido.latitud!, longitud: elegido.longitud! },
      idZona: elegido.idZona,
      esCentro: false,
    };
    orden++;
  }

  return plan;
}
