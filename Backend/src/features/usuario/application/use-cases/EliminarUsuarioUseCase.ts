import {
  RecursoNoEncontrado,
  ReglaDeNegocioViolada,
} from '../../../../shared/domain/DomainError.js';
import type { PresenciaUsuarioPort } from '../ports/PresenciaUsuarioPort.js';
import type { UsuarioRepositoryPort } from '../ports/UsuarioRepositoryPort.js';

/**
 * Removes a user from the active platform through a logical deletion.
 *
 * The record is kept so historical orders, routes, assignments, validations
 * and reschedules keep pointing to a real user. The user disappears from the
 * administration list, cannot log in again and any token already issued is
 * revoked.
 */
export class EliminarUsuarioUseCase {
  constructor(
    private readonly usuarios: UsuarioRepositoryPort,
    private readonly presencia: PresenciaUsuarioPort,
  ) {}

  /**
   * Marks the user as deleted.
   *
   * @param id User identifier to remove.
   * @param idSolicitante Identifier of the administrator performing the
   * action. Used to prevent self-deletion.
   * @throws {RecursoNoEncontrado} When the user does not exist or was already
   * deleted.
   * @throws {ReglaDeNegocioViolada} When the administrator tries to delete
   * their own account or the user still has unfinished work.
   */
  async execute(id: number, idSolicitante: number): Promise<void> {
    if (id === idSolicitante) {
      throw new ReglaDeNegocioViolada(
        'No puedes eliminar tu propia cuenta.',
      );
    }

    const usuario = await this.usuarios.buscarPorId(id);
    if (!usuario) {
      throw new RecursoNoEncontrado('Usuario', id);
    }

    if (await this.usuarios.tieneTrabajoActivo(id)) {
      throw new ReglaDeNegocioViolada(
        'No se puede eliminar el usuario porque tiene rutas activas o reprogramaciones pendientes. Reasigna primero su trabajo.',
      );
    }

    await this.usuarios.marcarEliminado(id);
    await this.presencia.revocar(id);
  }
}
