import type { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';

/** Minimal center reference embedded in the administrative user list. */
export interface CentroResumenUsuario {
  id: number;
  nombre: string;
}

/** Minimal fleet reference embedded in the administrative user list. */
export interface FlotaResumenUsuario {
  id: number;
  nombre: string;
}

/** Coordinator profile data exposed to administrators. */
export interface CoordinadorUsuarioOutput {
  especialidad: string;
  centrosCrearRuta: CentroResumenUsuario[];
  centrosValidarRuta: CentroResumenUsuario[];
}

/** Delivery driver profile data exposed to administrators. */
export interface RepartidorUsuarioOutput {
  edad: number;
  flota: FlotaResumenUsuario;
  centros: CentroResumenUsuario[];
}

/** Administrative view of a user, including its effective role. */
export interface UsuarioAdminOutput {
  id: number;
  correo: string;
  nombre: string;
  rolEfectivo: RolEfectivo;
  activo: boolean;
  coordinador: CoordinadorUsuarioOutput | null;
  repartidor: RepartidorUsuarioOutput | null;
}
