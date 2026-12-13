/** Relevant claims read from a JWT access token. */
export interface JwtPayload {
  /** Expiration date as a Unix timestamp in seconds. */
  exp?: number;
}

/**
 * Decodes the payload of a JWT without verifying its signature.
 *
 * The backend already validates the signature; the frontend only needs the
 * `exp` claim to know when the session must be closed.
 *
 * @param token JWT access token.
 * @returns The decoded payload, or `null` when the token is malformed.
 */
export function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const segmento = token.split('.')[1];
    if (!segmento) return null;

    const base64 = segmento.replace(/-/g, '+').replace(/_/g, '/');
    const relleno = '='.repeat((4 - (base64.length % 4)) % 4);
    const parsed: unknown = JSON.parse(atob(base64 + relleno));

    return typeof parsed === 'object' && parsed !== null
      ? (parsed as JwtPayload)
      : null;
  } catch {
    return null;
  }
}

/**
 * Checks whether a token is expired.
 *
 * Tokens without a readable payload or without `exp` are treated as expired,
 * because they cannot be proven valid.
 *
 * @param token JWT access token.
 * @param ahora Current time in milliseconds, useful for tests.
 * @returns `true` when the token must no longer be used.
 */
export function tokenExpirado(token: string, ahora = Date.now()): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return true;

  return payload.exp * 1000 <= ahora;
}
