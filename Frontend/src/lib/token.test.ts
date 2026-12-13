import { describe, expect, it } from 'vitest';
import { decodeJwtPayload, tokenExpirado } from './token';

/** Builds a JWT-shaped token with the given expiration in seconds. */
function crearToken(exp: number | undefined): string {
  const payload = btoa(JSON.stringify(exp === undefined ? {} : { exp }));
  return `header.${payload}.signature`;
}

describe('decodeJwtPayload', () => {
  it('decodifica las claims de un token válido', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;

    expect(decodeJwtPayload(crearToken(exp))).toEqual({ exp });
  });

  it('devuelve null cuando el token no tiene payload legible', () => {
    expect(decodeJwtPayload('jwt-token')).toBeNull();
    expect(decodeJwtPayload('header..signature')).toBeNull();
    expect(decodeJwtPayload('header.###.signature')).toBeNull();
  });
});

describe('tokenExpirado', () => {
  it('considera vigente un token con exp futuro', () => {
    const ahora = Date.now();
    const exp = Math.floor(ahora / 1000) + 3600;

    expect(tokenExpirado(crearToken(exp), ahora)).toBe(false);
  });

  it('considera vencido un token con exp pasado', () => {
    const ahora = Date.now();
    const exp = Math.floor(ahora / 1000) - 1;

    expect(tokenExpirado(crearToken(exp), ahora)).toBe(true);
  });

  it('considera vencido un token sin exp', () => {
    expect(tokenExpirado(crearToken(undefined))).toBe(true);
  });

  it('considera vencido un token malformado', () => {
    expect(tokenExpirado('jwt-token')).toBe(true);
  });
});
