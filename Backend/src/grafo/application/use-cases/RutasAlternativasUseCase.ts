import { NotFoundException } from '@nestjs/common';
import type { CaminoResult, Criterio } from '../../dto/camino.dto.js';
import type { GrafoRepositoryPort } from '../ports/GrafoRepositoryPort.js';

/** Resolves alternative paths between two zones. */
export class RutasAlternativasUseCase {
  constructor(private readonly grafo: GrafoRepositoryPort) {}

  /**
   * @param origenId Origin zone identifier.
   * @param destinoId Destination zone identifier.
   * @param criterio Cost criterion used by the graph query.
   * @param limite Maximum number of alternatives to return.
   * @returns Alternative paths ordered by cost.
   * @throws {NotFoundException} When no alternative path exists.
   */
  async execute(
    origenId: number,
    destinoId: number,
    criterio: Criterio,
    limite: number,
  ): Promise<CaminoResult[]> {
    const rutas = await this.grafo.rutasAlternativas(
      origenId,
      destinoId,
      criterio,
      limite,
    );

    if (rutas.length === 0) {
      throw new NotFoundException(
        `No existen rutas alternativas entre las zonas ${origenId} y ${destinoId}`,
      );
    }

    return rutas;
  }
}
