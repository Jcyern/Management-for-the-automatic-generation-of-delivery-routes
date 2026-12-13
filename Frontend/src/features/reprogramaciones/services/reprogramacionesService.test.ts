/**
 * Unit tests for the reprogramming HTTP contract.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { request } from '../../../lib/apiClient';
import { reprogramacionesService } from './reprogramacionesService';

vi.mock('../../../lib/apiClient', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../lib/apiClient')>();
  return { ...actual, request: vi.fn() };
});

const mockRequest = vi.mocked(request);

describe('reprogramacionesService', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('loads the visible requests', async () => {
    const solicitudes = [{ id: 1 }];
    mockRequest.mockResolvedValue(solicitudes as never);

    await expect(reprogramacionesService.getAll()).resolves.toBe(
      solicitudes,
    );
    expect(mockRequest).toHaveBeenCalledWith('/reprogramaciones');
  });

  it('creates a request for the selected stop', async () => {
    mockRequest.mockResolvedValue([{ id: 1 }] as never);

    await reprogramacionesService.create({ idParada: 10 });

    expect(mockRequest).toHaveBeenCalledWith('/reprogramaciones/parada', {
      method: 'POST',
      body: JSON.stringify({ idParada: 10 }),
    });
  });

  it('sends the coordinator approval with the new date', async () => {
    mockRequest.mockResolvedValue({ id: 1 } as never);

    await reprogramacionesService.resolve(
      1,
      true,
      '2026-12-15T09:00:00.000Z',
    );

    expect(mockRequest).toHaveBeenCalledWith('/reprogramaciones/1', {
      method: 'PUT',
      body: JSON.stringify({
        resultado: true,
        fechaReprogramada: '2026-12-15T09:00:00.000Z',
      }),
    });
  });

  it('sends a rejection without a date', async () => {
    mockRequest.mockResolvedValue({ id: 1 } as never);

    await reprogramacionesService.resolve(1, false);

    expect(mockRequest).toHaveBeenCalledWith('/reprogramaciones/1', {
      method: 'PUT',
      body: JSON.stringify({ resultado: false }),
    });
  });
});
