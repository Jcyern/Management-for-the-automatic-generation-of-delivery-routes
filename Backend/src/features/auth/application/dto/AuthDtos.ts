import type { RolEfectivo } from '../../domain/RolEfectivo.js';
import type {
  CoordinadorPersistido,
  RepartidorPersistido,
  UsuarioRegistrado,
} from '../ports/AuthRepositoryPort.js';

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  nombre: string;
  rol: RolEfectivo;
  edad?: number;
  idFlota?: number;
  centrosIds?: number[];
  centrosCrearIds?: number[];
  centrosValidarIds?: number[];
}

export interface UsuarioAutenticado {
  id: number;
  correo: string;
  nombre: string;
  rol: string;
  rolEfectivo: RolEfectivo;
  coordinador?: CoordinadorPersistido | null;
  repartidor?: RepartidorPersistido | null;
}

export interface LoginOutput {
  user: UsuarioAutenticado;
  accessToken: string;
}

export interface RegisterOutput extends UsuarioRegistrado {
  rolEfectivo: RolEfectivo;
}
