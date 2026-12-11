import { Injectable } from '@nestjs/common';
import { Neo4jService } from '../../../../neo4j/neo4j.service.js';
import type {
  CaminoResult,
  Criterio,
} from '../../../dto/camino.dto.js';
import type {
  CostoZonas,
  GrafoRepositoryPort,
} from '../../../application/ports/GrafoRepositoryPort.js';

const PESO_POR_CRITERIO: Record<Criterio, string> = {
  distancia: 'distanciaKm',
  tiempo: 'tiempoMin',
};

const MAX_SALTOS = 6;
const MAX_LIMITE = 10;

/** Neo4j adapter for the graph queries exposed by the grafo context. */
@Injectable()
export class Neo4jGrafoRepository implements GrafoRepositoryPort {
  constructor(private readonly neo4j: Neo4jService) {}

  async caminoMasCorto(
    origenId: number,
    destinoId: number,
    criterio: Criterio,
  ): Promise<CaminoResult | null> {
    const peso = PESO_POR_CRITERIO[criterio];
    const filas = await this.neo4j.read<CaminoResult>(
      `MATCH (a:Zona {id: $origen}), (b:Zona {id: $destino})
       CALL apoc.algo.dijkstra(a, b, 'CONECTA', '${peso}')
       YIELD path, weight
       WITH path, weight,
            reduce(d = 0.0, r IN relationships(path) | d + toFloat(r.distanciaKm)) AS distancia,
            reduce(t = 0.0, r IN relationships(path) | t + toFloat(r.tiempoMin)) AS tiempo
       RETURN [n IN nodes(path) | n.id] AS zonas,
              round(distancia * 100) / 100 AS distanciaKm,
              round(tiempo * 100) / 100 AS tiempoMin,
              round(weight * 100) / 100 AS costo,
              length(path) AS saltos`,
      { origen: origenId, destino: destinoId },
    );

    return filas[0] ?? null;
  }

  async rutasAlternativas(
    origenId: number,
    destinoId: number,
    criterio: Criterio,
    limite: number,
  ): Promise<CaminoResult[]> {
    const peso = PESO_POR_CRITERIO[criterio];
    const tope = Math.min(Math.max(limite, 1), MAX_LIMITE);

    return this.neo4j.read<CaminoResult>(
      `MATCH (a:Zona {id: $origen}), (b:Zona {id: $destino})
       CALL apoc.algo.allSimplePaths(a, b, 'CONECTA', ${MAX_SALTOS})
       YIELD path
       WITH path,
            reduce(d = 0.0, r IN relationships(path) | d + toFloat(r.distanciaKm)) AS distancia,
            reduce(t = 0.0, r IN relationships(path) | t + toFloat(r.tiempoMin)) AS tiempo
       WITH path, distancia, tiempo,
            CASE '${peso}' WHEN 'distanciaKm' THEN distancia ELSE tiempo END AS costo
       RETURN [n IN nodes(path) | n.id] AS zonas,
              round(distancia * 100) / 100 AS distanciaKm,
              round(tiempo * 100) / 100 AS tiempoMin,
              round(costo * 100) / 100 AS costo,
              length(path) AS saltos
       ORDER BY costo ASC
       LIMIT ${tope}`,
      { origen: origenId, destino: destinoId },
    );
  }

  /**
   * Calculates the cost between pairs of zones using the shortest path for the
   * requested criterion. Pairs without a path are omitted from the result.
   */
  async matrizCostos(
    zonaIds: number[],
    criterio: Criterio,
  ): Promise<CostoZonas[]> {
    const ids = [...new Set(zonaIds)];
    const pares: Array<{ origen: number; destino: number }> = [];
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        pares.push({ origen: ids[i]!, destino: ids[j]! });
      }
    }
    if (pares.length === 0) return [];

    const peso = PESO_POR_CRITERIO[criterio];
    return this.neo4j.read<CostoZonas>(
      `UNWIND $pares AS par
       MATCH (a:Zona {id: par.origen}), (b:Zona {id: par.destino})
       CALL apoc.algo.dijkstra(a, b, 'CONECTA', '${peso}')
       YIELD path, weight
       RETURN par.origen AS origen,
              par.destino AS destino,
              weight AS costo,
              reduce(d = 0.0, r IN relationships(path) | d + toFloat(r.distanciaKm)) AS distanciaKm,
              reduce(t = 0.0, r IN relationships(path) | t + toFloat(r.tiempoMin)) AS tiempoMin`,
      { pares },
    );
  }
}
