import { SetMetadata } from '@nestjs/common';
import { RolEfectivo } from '../../../domain/RolEfectivo.js';
import { ROLES_KEY } from './auth.constants.js';

/**
 * Declares the effective roles allowed to access a route.
 *
 * @param roles Effective roles accepted by the guarded route.
 * @returns Metadata decorator consumed by `RolesGuard`.
 */
export const Roles = (...roles: RolEfectivo[]) =>
  SetMetadata(ROLES_KEY, roles);
