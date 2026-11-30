import type { EspecialidadCoordinador, RolUsuario } from './roles.types.js';

export interface LogisticoPerfil {
  id: number;
  nombre: string;
}

export interface SupervisorPerfil {
  id: number;
  nombre: string;
}

export interface AdministradorPerfil {
  id: number;
  nombre: string;
}

export interface CoordinadorPerfil {
  idUser: number;
  nombre: string;
  especialidad: EspecialidadCoordinador;
  logistico: LogisticoPerfil | null;
  supervisor: SupervisorPerfil | null;
  administrador: AdministradorPerfil | null;
}

export interface CentroResumen {
  id: number;
  nombre: string;
}

export interface FlotaResumen {
  id: number;
  nombre: string;
}

export interface RepartidorPerfil {
  idUser: number;
  nombre: string;
  edad: number;
  idFlota: number;
  centros: CentroResumen[];
  flota: FlotaResumen;
}

/** Usuario con sus perfiles, tal como lo necesita el login. */
export interface UsuarioAutenticado {
  id: number;
  correo: string;
  nombre: string;
  password: string;
  rol: RolUsuario;
  coordinador: CoordinadorPerfil | null;
  repartidor: RepartidorPerfil | null;
}

/** Usuario devuelto tras el registro, sin contraseña. */
export interface UsuarioRegistrado {
  id: number;
  correo: string;
  nombre: string;
  rol: RolUsuario;
}

/** Datos que el servicio entrega al repositorio para registrar un usuario. */
export interface RegistrarUsuarioData {
  email: string;
  passwordHash: string;
  nombre: string;
  esCoordinador: boolean;
  edad: number | null;
  idFlota: number | null;
  centrosIds: number[];
  especialidad: EspecialidadCoordinador | null;
  centrosCrearIds: number[];
  centrosValidarIds: number[];
}
