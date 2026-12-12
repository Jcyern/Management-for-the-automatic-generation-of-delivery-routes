import { Module } from '@nestjs/common';
import { PresenciaService } from './presencia.service.js';

/**
 * Provides the user presence service backed by Redis.
 *
 * `RedisModule` is global, so `RedisService` is available for injection
 * without importing it here.
 */
@Module({
  providers: [PresenciaService],
  exports: [PresenciaService],
})
export class PresenciaModule {}
