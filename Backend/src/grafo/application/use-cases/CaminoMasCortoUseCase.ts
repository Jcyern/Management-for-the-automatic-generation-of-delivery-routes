import { NotFoundException } from '@nestjs/common';
import type { CaminoResult, Criterio } from '../../dto/camino.dto.js';
import type { GrafoRepositoryPort } from '../ports/GrafoRepositoryPort.js';

/** Resolves the best path between two zones. */
export class CaminoMasCortoUseCase {
  constructor(private readonly grafo: GrafoRepositoryPort) {}

  /**
   * @param origenId Origin zone identifier.
   * @param destinoId Destination zone identifier.
   * @param criterio Cost criterion used by the graph query.
   * @returns The shortest path and its metrics.
   * @throws {NotFoundException} When no path exists between the zones.
   */
  async execute(
    origenId: number,
    destinoId: number,
    criterio: Criterio,
  ): Promise<CaminoResult> {
    const camino = await this.grafo.caminoMasCorto(
      origenId,
      destinoId,
      criterio,
    );

    if (!camino) {
      throw new NotFoundException(
        `No hay camino entre las zonas ${origenId} y ${destinoId}`,
      );
    }

    return camino;
  }
}
