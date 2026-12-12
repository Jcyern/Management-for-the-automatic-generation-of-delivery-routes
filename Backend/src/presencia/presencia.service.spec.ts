import { describe, expect, it, vi } from 'vitest';
import type { RedisService } from '../redis/redis.service.js';
import {
  PresenciaService,
  TTL_PRESENCIA_SEGUNDOS,
} from './presencia.service.js';

function crearRedis() {
  return {
    setJson: vi.fn().mockResolvedValue(undefined),
    del: vi.fn().mockResolvedValue(undefined),
    mget: vi.fn(),
  } as unknown as RedisService;
}

describe('PresenciaService', () => {
  it('guarda la actividad con el TTL configurado', async () => {
    const redis = crearRedis();
    const servicio = new PresenciaService(redis);

    await servicio.marcarActividad(9);

    expect(redis.setJson).toHaveBeenCalledWith(
      'usuario:9:en-linea',
      expect.any(String),
      TTL_PRESENCIA_SEGUNDOS,
    );
  });

  it('elimina la marca al marcar desconectado', async () => {
    const redis = crearRedis();
    const servicio = new PresenciaService(redis);

    await servicio.marcarDesconectado(9);

    expect(redis.del).toHaveBeenCalledWith('usuario:9:en-linea');
  });

  it('resuelve solo los identificadores con marca presente', async () => {
    const redis = crearRedis();
    vi.mocked(redis.mget).mockResolvedValue(['2026-12-11T22:00:00Z', null, 'x']);
    const servicio = new PresenciaService(redis);

    const enLinea = await servicio.estanEnLinea([1, 2, 3]);

    expect(redis.mget).toHaveBeenCalledWith([
      'usuario:1:en-linea',
      'usuario:2:en-linea',
      'usuario:3:en-linea',
    ]);
    expect([...enLinea]).toEqual([1, 3]);
  });

  it('no consulta Redis cuando no hay identificadores', async () => {
    const redis = crearRedis();
    const servicio = new PresenciaService(redis);

    const enLinea = await servicio.estanEnLinea([]);

    expect(redis.mget).not.toHaveBeenCalled();
    expect(enLinea.size).toBe(0);
  });
});
