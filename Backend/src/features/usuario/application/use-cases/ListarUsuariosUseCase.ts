import { calcularRolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import type { UsuarioAdminOutput } from '../dto/UsuarioDtos.js';
import type { PresenciaUsuarioPort } from '../ports/PresenciaUsuarioPort.js';
import type { UsuarioRepositoryPort } from '../ports/UsuarioRepositoryPort.js';

/**
 * Lists every registered user with the effective role used by the
 * application and the profile data needed by the administration page.
 */
export class ListarUsuariosUseCase {
  constructor(
    private readonly usuarios: UsuarioRepositoryPort,
    private readonly presencia: PresenciaUsuarioPort,
  ) {}

  /**
   * Retrieves all users in ascending identifier order.
   *
   * @returns The administrative view of every registered user, including
   * whether they are currently active in the application.
   */
  async execute(): Promise<UsuarioAdminOutput[]> {
    const usuarios = await this.usuarios.listar();
    const enLinea = await this.presencia.estanEnLinea(
      usuarios.map((usuario) => usuario.id),
    );

    return usuarios.map((usuario) => ({
      id: usuario.id,
      correo: usuario.correo,
      nombre: usuario.nombre,
      rolEfectivo: calcularRolEfectivo({
        rol: usuario.rol,
        coordinador: usuario.coordinador
          ? { especialidad: usuario.coordinador.especialidad }
          : null,
      }),
      activo: enLinea.has(usuario.id),
      coordinador: usuario.coordinador,
      repartidor: usuario.repartidor,
    }));
  }
}
