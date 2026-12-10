import { ForbiddenException } from '@nestjs/common';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import type { ReprogramacionDetalleOutput } from '../dto/ReprogramacionDtos.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';

/** Lists reschedule requests scoped to the authenticated role. */
export class ListarReprogramacionesUseCase {
  constructor(private readonly repo: ReprogramacionRepositoryPort) {}

  /**
   * Returns the requests visible to the current user.
   *
   * @param userId Authenticated user identifier.
   * @param rol Effective role used to apply the visibility scope.
   * @returns Reschedule requests enriched with order and people data.
   */
  async execute(
    userId: number,
    rol: RolEfectivo,
  ): Promise<ReprogramacionDetalleOutput[]> {
    switch (rol) {
      case RolEfectivo.REPARTIDOR:
        return this.repo.listar({ idRepartidor: userId });
      case RolEfectivo.LOGISTICO:
        return this.repo.listar({ idCoordinador: userId });
      case RolEfectivo.ADMINISTRADOR:
        return this.repo.listar({});
      default:
        throw new ForbiddenException(
          'No tienes permiso para consultar reprogramaciones.',
        );
    }
  }
}
