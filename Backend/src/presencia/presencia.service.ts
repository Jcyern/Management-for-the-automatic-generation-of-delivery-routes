import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';

/** How long a user is considered online after their last authenticated request. */
export const TTL_PRESENCIA_SEGUNDOS = 5 * 60;

/**
 * Tracks whether users have made an authenticated request recently.
 *
 * A Redis key per user with a short TTL acts as a heartbeat: every
 * authenticated request renews it, and Redis removes it automatically once
 * the user stops interacting with the application.
 */
@Injectable()
export class PresenciaService {
  constructor(private readonly redis: RedisService) {}

  private clave(idUsuario: number): string {
    return `usuario:${idUsuario}:en-linea`;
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
}
