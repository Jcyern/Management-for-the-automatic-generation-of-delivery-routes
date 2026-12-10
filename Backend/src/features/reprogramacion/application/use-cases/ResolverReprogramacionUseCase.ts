import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import { RecursoNoEncontrado } from '../../../../shared/domain/DomainError.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { aReprogramacionOutput } from '../mappers/ReprogramacionMapper.js';

/** Resolves a pending reschedule request on behalf of a coordinator. */
export class ResolverReprogramacionUseCase {
  constructor(private readonly repo: ReprogramacionRepositoryPort) {}

  /**
   * Approves or rejects the request and applies the effect to the whole stop.
   *
   * @param id Request identifier.
   * @param resultado Coordinator decision.
   * @param userId Authenticated user identifier.
   * @param rol Effective role used to enforce ownership.
   * @param fechaReprogramada New estimated date chosen on approval.
   * @returns The updated request.
   */
  async execute(
    id: number,
    resultado: boolean,
    userId: number,
    rol: RolEfectivo,
    fechaReprogramada?: string,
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

    let fecha: Date | null = null;

    if (resultado) {
      if (!fechaReprogramada) {
        throw new BadRequestException(
          'La fecha reprogramada es obligatoria al aprobar la solicitud.',
        );
      }

      fecha = new Date(fechaReprogramada);

      if (Number.isNaN(fecha.getTime())) {
        throw new BadRequestException(
          'La fecha reprogramada no es una fecha válida.',
        );
      }

      if (fecha.getTime() <= Date.now()) {
        throw new BadRequestException(
          'La fecha reprogramada debe ser futura.',
        );
      }
    }

    const actualizada = rep.resolver(resultado, fecha);
    const guardada = await this.repo.resolverPorParada(actualizada);
    return aReprogramacionOutput(guardada);
  }
}
