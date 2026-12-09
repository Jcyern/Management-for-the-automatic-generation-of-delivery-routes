import type {
  CostoZonas,
  CriterioPlanificacion,
} from '../../domain/ruta.types.js';

export const COSTOS_ZONAS_PORT = Symbol('COSTOS_ZONAS_PORT');

/** Costos entre zonas, obtenidos del servicio de grafo Neo4j existente. */
export interface CostosZonasPort {
  obtenerMatriz(
    zonasIds: number[],
    criterio: CriterioPlanificacion,
  ): Promise<CostoZonas[]>;
}
