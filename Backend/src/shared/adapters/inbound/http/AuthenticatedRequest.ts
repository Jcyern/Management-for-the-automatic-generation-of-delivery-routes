import type { RolEfectivo } from '../../../../features/auth/domain/RolEfectivo.js';

/** Authenticated principal exposed by the JWT strategy. */
export interface AuthenticatedUser {
  userId: number;
  email: string;
  rol: RolEfectivo;
}

/** Minimal HTTP request contract used by authorization-aware controllers. */
export interface AuthenticatedRequest {
  user: AuthenticatedUser;
}
