import type {
  CentroResumenUsuario,
  FlotaResumenUsuario,
} from '../dto/UsuarioDtos.js';

export const USUARIO_REPOSITORY = Symbol('USUARIO_REPOSITORY');

/** Coordinator data required to resolve the effective role. */
export interface CoordinadorUsuarioDatos {
  especialidad: string;
  centrosCrearRuta: CentroResumenUsuario[];
  centrosValidarRuta: CentroResumenUsuario[];
}

/** Delivery driver data exposed in the administrative list. */
export interface RepartidorUsuarioDatos {
  edad: number;
  flota: FlotaResumenUsuario;
  centros: CentroResumenUsuario[];
}

/** Raw user data returned by the persistence adapter. */
export interface UsuarioAdminDatos {
  id: number;
  correo: string;
  nombre: string;
  rol: string;
  coordinador: CoordinadorUsuarioDatos | null;
  repartidor: RepartidorUsuarioDatos | null;
}

export interface UsuarioRepositoryPort {
  listar(): Promise<UsuarioAdminDatos[]>;

  /**
   * Finds an active user by identifier.
   *
   * @param id User identifier.
   * @returns The user data, or `null` when it does not exist or was deleted.
   */
  buscarPorId(id: number): Promise<UsuarioAdminDatos | null>;

  /**
   * Performs the logical deletion of a user.
   *
   * @param id User identifier.
   */
  marcarEliminado(id: number): Promise<void>;

  /**
   * Checks whether the user still owns unfinished operational work.
   *
   * A user with active routes, assignments or pending reschedules cannot be
   * removed until that work is reassigned or completed.
   *
   * @param id User identifier.
   */
  tieneTrabajoActivo(id: number): Promise<boolean>;
}
