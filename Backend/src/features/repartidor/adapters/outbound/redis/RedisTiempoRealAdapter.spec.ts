import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TiempoRealService } from '../../../../../tiempo-real/tiempo-real.service.js';
import { RedisTiempoRealAdapter } from './RedisTiempoRealAdapter.js';

describe('RedisTiempoRealAdapter', () => {
  const tiempoReal = {
    obtenerDisponibilidad: vi.fn(),
  };
  let adapter: RedisTiempoRealAdapter;

  beforeEach(() => {
    vi.resetAllMocks();
    adapter = new RedisTiempoRealAdapter(
      tiempoReal as unknown as TiempoRealService,
    );
  });

  it('delega la disponibilidad en TiempoRealService', async () => {
    tiempoReal.obtenerDisponibilidad.mockResolvedValue(true);

    await expect(adapter.estaDisponible(7)).resolves.toBe(true);
    expect(tiempoReal.obtenerDisponibilidad).toHaveBeenCalledWith(7);
  });
});
