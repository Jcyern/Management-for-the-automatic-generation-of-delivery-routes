import type { RolEfectivo } from '../../domain/RolEfectivo.js';

export const AUTH_REPOSITORY = Symbol('AUTH_REPOSITORY');

export interface CentroResumen {
  id: number;
  nombre: string;
}

export interface PerfilSubtipoPersistido {
  id: number;
  nombre: string;
}

export interface FlotaPersistida {
  id: number;
  nombre: string;
}

export interface CoordinadorPersistido {
  especialidad: string;
  logistico: PerfilSubtipoPersistido | null;
  supervisor: PerfilSubtipoPersistido | null;
  administrador: PerfilSubtipoPersistido | null;
  centrosCrearRuta: CentroResumen[];
  centrosValidarRuta: CentroResumen[];
}

export interface RepartidorPersistido {
  centros: CentroResumen[];
  flota: FlotaPersistida | null;
}

export interface UsuarioPersistido {
  id: number;
  correo: string;
  password: string;
  nombre: string;
  rol: string;
  /// Fecha de baja lógica. Null o ausente mientras el usuario está activo.
  eliminadoEn: Date | null;
  coordinador: CoordinadorPersistido | null;
  repartidor: RepartidorPersistido | null;
}

export interface DatosRegistroRepartidor {
  tipo: 'REPARTIDOR';
  correo: string;
  password: string;
  nombre: string;
  edad: number;
  idFlota: number;
  centrosIds: number[];
}

export interface DatosRegistroCoordinador {
  tipo: 'COORDINADOR';
  correo: string;
  password: string;
  nombre: string;
  especialidad: string;
  rolEfectivo: Exclude<RolEfectivo, RolEfectivo.REPARTIDOR>;
  centrosCrearIds: number[];
  centrosValidarIds: number[];
}

export type DatosRegistroUsuario =
  | DatosRegistroRepartidor
  | DatosRegistroCoordinador;

export interface UsuarioRegistrado {
  id: number;
  correo: string;
  nombre: string;
  rol: string;
}

export interface AuthRepositoryPort {
  buscarPorCorreo(correo: string): Promise<UsuarioPersistido | null>;
  registrarUsuario(data: DatosRegistroUsuario): Promise<UsuarioRegistrado>;
  actualizarPassword(id: number, password: string): Promise<void>;
}
