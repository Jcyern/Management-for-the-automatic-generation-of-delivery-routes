import type {
  RegistrarUsuarioData,
  UsuarioAutenticado,
  UsuarioRegistrado,
} from '../../domain/auth.types.js';

export const AUTH_REPOSITORY = Symbol('AUTH_REPOSITORY');

export interface AuthRepositoryPort {
  buscarPorCorreo(email: string): Promise<UsuarioAutenticado | null>;
  existePorCorreo(email: string): Promise<boolean>;
  actualizarPassword(id: number, passwordHash: string): Promise<void>;
  registrar(data: RegistrarUsuarioData): Promise<UsuarioRegistrado>;
}
