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
}
