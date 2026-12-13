import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';

/** How long a user is considered online after their last authenticated request. */
export const TTL_PRESENCIA_SEGUNDOS = 5 * 60;

/** How long a deleted user's token is rejected. Matches the JWT lifetime. */
export const TTL_REVOCACION_SEGUNDOS = 24 * 60 * 60;

/**
 * Tracks whether users have made an authenticated request recently.
 *
 * A Redis key per user with a short TTL acts as a heartbeat: every
 * authenticated request renews it, and Redis removes it automatically once
 * the user stops interacting with the application.
 *
 * It also keeps a revocation mark so a deleted user cannot keep using an
 * already-issued token until it expires.
 */
@Injectable()
export class PresenciaService {
  constructor(private readonly redis: RedisService) {}

  private clave(idUsuario: number): string {
    return `usuario:${idUsuario}:en-linea`;
  }

  private claveRevocacion(idUsuario: number): string {
    return `usuario:${idUsuario}:revocado`;
  }

  /**
   * Marks the user as active and renews the presence TTL.
   *
   * @param idUsuario User identifier taken from the JWT.
   */
  async marcarActividad(idUsuario: number): Promise<void> {
    await this.redis.setJson(
      this.clave(idUsuario),
      new Date().toISOString(),
      TTL_PRESENCIA_SEGUNDOS,
    );
  }

  /**
   * Removes the presence mark immediately, for example after an explicit
   * logout.
   *
   * @param idUsuario User identifier taken from the JWT.
   */
  async marcarDesconectado(idUsuario: number): Promise<void> {
    await this.redis.del(this.clave(idUsuario));
  }

  /**
   * Resolves which of the given users are currently online.
   *
   * @param ids User identifiers to check.
   * @returns The subset of identifiers that still have a presence mark.
   */
  async estanEnLinea(ids: number[]): Promise<Set<number>> {
    if (ids.length === 0) return new Set();

    const valores = await this.redis.mget(ids.map((id) => this.clave(id)));
    return new Set(ids.filter((_, indice) => valores[indice] !== null));
  }

  /**
   * Marks a user as deleted and invalidates any token already issued.
   *
   * @param idUsuario User identifier.
   * @param ttlSegundos How long the revocation mark lives. Defaults to the
   * maximum JWT lifetime.
   */
  async revocar(
    idUsuario: number,
    ttlSegundos = TTL_REVOCACION_SEGUNDOS,
  ): Promise<void> {
    await this.redis.setJson(
      this.claveRevocacion(idUsuario),
      true,
      ttlSegundos,
    );
    await this.marcarDesconectado(idUsuario);
  }

  /**
   * Checks whether a user's sessions were revoked after a deletion.
   *
   * @param idUsuario User identifier.
   */
  async estaRevocado(idUsuario: number): Promise<boolean> {
    return (await this.redis.get(this.claveRevocacion(idUsuario))) !== null;
  }
}
