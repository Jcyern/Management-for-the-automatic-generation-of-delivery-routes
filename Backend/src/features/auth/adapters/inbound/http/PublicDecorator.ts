import { SetMetadata } from '@nestjs/common';
import { IS_PUBLIC_KEY } from './auth.constants.js';

/**
 * Marks an HTTP route as accessible without authentication.
 *
 * @returns Metadata decorator consumed by `JwtAuthGuard`.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
