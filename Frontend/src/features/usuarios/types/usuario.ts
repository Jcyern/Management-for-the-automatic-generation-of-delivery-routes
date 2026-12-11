/** Roles that can be assigned when creating a user. */
export type UsuarioRol =
  | 'administrador'
  | 'logistico'
  | 'supervisor'
  | 'repartidor';

/** Minimal center reference embedded in a user profile. */
export interface CentroUsuario {
  id: number;
  nombre: string;
}

/** Minimal fleet reference embedded in a driver profile. */
export interface FlotaUsuario {
  id: number;
  nombre: string;
}

/** Coordinator profile returned by the administrative user endpoint. */
export interface CoordinadorUsuario {
  especialidad: string;
  centrosCrearRuta: CentroUsuario[];
  centrosValidarRuta: CentroUsuario[];
}

/** Delivery driver profile returned by the administrative user endpoint. */
export interface RepartidorUsuario {
  edad: number;
  flota: FlotaUsuario;
  centros: CentroUsuario[];
}

/** User row shown in the administrative user list. */
export interface UsuarioAdmin {
  id: number;
  correo: string;
  nombre: string;
  rol: UsuarioRol;
  activo: boolean;
  coordinador: CoordinadorUsuario | null;
  repartidor: RepartidorUsuario | null;
}

/** Common fields for every user creation request. */
interface CrearUsuarioBase {
  email: string;
  password: string;
  nombre: string;
}

/** Payload for creating a delivery driver. */
export interface CrearRepartidorInput extends CrearUsuarioBase {
  rol: 'repartidor';
  edad: number;
  idFlota: number;
  centrosIds: number[];
}

/** Payload for creating an administrative or logistics user. */
export interface CrearCoordinadorInput extends CrearUsuarioBase {
  rol: 'administrador' | 'logistico' | 'supervisor';
  centrosCrearIds: number[];
  centrosValidarIds: number[];
}

/** Payload accepted by the user administration page. */
export type CrearUsuarioInput = CrearRepartidorInput | CrearCoordinadorInput;

/** Response returned after a user is created. */
export interface UsuarioCreado {
  id: number;
  correo: string;
  nombre: string;
  rol: string;
  rolEfectivo: string;
}
