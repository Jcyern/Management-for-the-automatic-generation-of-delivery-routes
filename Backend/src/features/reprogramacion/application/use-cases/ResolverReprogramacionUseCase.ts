import { ForbiddenException } from '@nestjs/common';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import { RecursoNoEncontrado } from '../../../../shared/domain/DomainError.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { aReprogramacionOutput } from '../mappers/ReprogramacionMapper.js';

/** Resolves a pending reschedule request on behalf of a coordinator. */
export class ResolverReprogramacionUseCase {
  constructor(private readonly repo: ReprogramacionRepositoryPort) {}

  /**
   * Marks a pending request as approved or rejected.
   *
   * @param id Request identifier.
   * @param resultado Coordinator decision.
   * @param userId Authenticated user identifier.
   * @param rol Effective role used to enforce ownership.
   * @returns The updated request.
   */
  async execute(
    id: number,
    resultado: boolean,
    userId: number,
    rol: RolEfectivo,
  ) {
    const rep = await this.repo.buscarPorId(id);
    if (!rep) throw new RecursoNoEncontrado('Reprogramacion', id);

    if (
      rol !== RolEfectivo.ADMINISTRADOR &&
      rep.idCoordinador !== userId
    ) {
      throw new ForbiddenException(
        'No puedes resolver una reprogramación de otro coordinador.',
      );
    }

    const actualizada = rep.resolver(resultado);
    const guardada = await this.repo.guardar(actualizada);
    return aReprogramacionOutput(guardada);
  }
}
