import type { RolEfectivo } from '../../domain/RolEfectivo.js';

export const TOKEN_GENERATOR = Symbol('TOKEN_GENERATOR');

export interface TokenPayload {
  sub: number;
  email: string;
  rol: RolEfectivo;
}

export interface TokenGeneratorPort {
  generate(payload: TokenPayload): Promise<string>;
}
