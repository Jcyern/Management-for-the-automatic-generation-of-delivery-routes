import { Injectable } from '@nestjs/common';
import type { Criterio } from '../../../../../grafo/dto/camino.dto.js';
import { GrafoService } from '../../../../../grafo/grafo.service.js';
import type { CostosZonasPort } from '../../../application/ports/CostosZonasPort.js';
import type {
  CostoZonas,
  CriterioPlanificacion,
} from '../../../domain/ruta.types.js';

/** Adaptador outbound: expone el grafo Neo4j como CostosZonasPort. */
@Injectable()
export class GrafoCostosZonasAdapter implements CostosZonasPort {
  constructor(private readonly grafo: GrafoService) {}

  async obtenerMatriz(
    zonasIds: number[],
    criterio: CriterioPlanificacion,
  ): Promise<CostoZonas[]> {
    const costos = await this.grafo.matrizCostos(
      zonasIds,
      criterio as Criterio,
    );
    return costos.map((c) => ({
      origen: c.origen,
      destino: c.destino,
      costo: c.costo,
      distanciaKm: c.distanciaKm,
      tiempoMin: c.tiempoMin,
    }));
  }
}
