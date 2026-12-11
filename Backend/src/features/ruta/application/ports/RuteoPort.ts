/**
 * Servicio de ruteo sobre calles reales (OSRM).
 *
 * El puerto mantiene el dominio independiente del proveedor: los casos de uso
 * solo conocen coordenadas, orden de visita, tramos y geometría.
 */

export const RUTEO_PORT = Symbol('RUTEO_PORT');

/** Punto geográfico de entrada para el motor de ruteo. */
export interface PuntoRuta {
  latitud: number;
  longitud: number;
}

/** Métricas de un tramo entre dos paradas consecutivas. */
export interface TramoRuta {
  distanciaKm: number;
  tiempoMin: number;
}

/** Plan de visita devuelto por el motor de ruteo. */
export interface PlanRutaOptimo {
  /**
   * Índices (0-based) de los pedidos de entrada en el orden óptimo de visita.
   *
   * El primer punto enviado al motor es siempre el centro de distribución, por
   * lo que el índice 0 de `orden` corresponde al primer pedido, no al centro.
   */
  orden: number[];

  /** Métricas del tramo que llega a cada parada, en el mismo orden que `orden`. */
  tramos: TramoRuta[];

  /** Geometría de la ruta como pares `[latitud, longitud]`. */
  geometria: [number, number][];

  /** Distancia total de la ruta en kilómetros. */
  distanciaTotalKm: number;

  /** Tiempo total de conducción en minutos. */
  tiempoTotalMin: number;
}

/** Opciones opcionales de ruteo. */
export interface OpcionesRuteo {
  /** Perfil de OSRM (`driving`, `walking`, ...). Por defecto el configurado. */
  perfil?: string;
}

/**
 * Puerto de ruteo. `optimizarRuta` resuelve el orden de visita (TSP) y
 * `geometriaRuta` dibuja un recorrido con un orden ya fijado.
 */
export interface RuteoPort {
  /**
   * Calcula el orden óptimo de visita y la geometría de la ruta.
   *
   * @param puntos Centro de distribución seguido de los pedidos.
   * @param opciones Perfil de ruteo opcional.
   */
  optimizarRuta(
    puntos: readonly PuntoRuta[],
    opciones?: OpcionesRuteo,
  ): Promise<PlanRutaOptimo>;

  /**
   * Calcula la geometría que sigue las calles para un orden ya fijado.
   *
   * @param puntos Puntos en el orden exacto en que deben visitarse.
   * @param opciones Perfil de ruteo opcional.
   * @returns Pares `[latitud, longitud]`.
   */
  geometriaRuta(
    puntos: readonly PuntoRuta[],
    opciones?: OpcionesRuteo,
  ): Promise<[number, number][]>;
}
