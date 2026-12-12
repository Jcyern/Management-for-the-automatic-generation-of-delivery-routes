import { Injectable, Logger } from '@nestjs/common';
import { PresenciaService } from '../../../../../presencia/presencia.service.js';
import type { PresenciaUsuarioPort } from '../../../application/ports/PresenciaUsuarioPort.js';

/**
 * Adapter that reads user presence from Redis.
 *
 * Presence is auxiliary information: if Redis fails, the user list still
 * loads and every user is reported as disconnected.
 */
@Injectable()
export class RedisPresenciaUsuarioAdapter implements PresenciaUsuarioPort {
  private readonly logger = new Logger(RedisPresenciaUsuarioAdapter.name);

  constructor(private readonly presencia: PresenciaService) {}

  async estanEnLinea(ids: number[]): Promise<Set<number>> {
    try {
      return await this.presencia.estanEnLinea(ids);
    } catch (error) {
      this.logger.warn(
        `No se pudo consultar la presencia de usuarios: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return new Set();
    }
  }

  async revocar(id: number): Promise<void> {
    try {
      await this.presencia.revocar(id);
    } catch (error) {
      this.logger.warn(
        `No se pudo revocar la sesión del usuario ${id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
