import type { CaminoResult, Criterio } from '../../dto/camino.dto.js';

export const GRAFO_REPOSITORY = Symbol('GRAFO_REPOSITORY');

/** Cost and duration for a pair of zones in the graph. */
export interface CostoZonas {
  origen: number;
  destino: number;
  costo: number;
  distanciaKm: number;
  tiempoMin: number;
}

/** Outbound graph query contract used by the grafo use cases. */
export interface GrafoRepositoryPort {
  /** Returns the best path between two zones, or null when none exists. */
  caminoMasCorto(
    origenId: number,
    destinoId: number,
    criterio: Criterio,
  ): Promise<CaminoResult | null>;

  /** Returns alternative paths between two zones, ordered by cost. */
  rutasAlternativas(
    origenId: number,
    destinoId: number,
    criterio: Criterio,
    limite: number,
  ): Promise<CaminoResult[]>;

  /** Returns the pairwise cost matrix for the given zones. */
  matrizCostos(
    zonaIds: number[],
    criterio: Criterio,
  ): Promise<CostoZonas[]>;
}
