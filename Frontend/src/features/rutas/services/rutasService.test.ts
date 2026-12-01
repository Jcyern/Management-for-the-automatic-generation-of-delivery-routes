/**
 * Unit tests for route-assignment service error mapping.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, request } from '../../../lib/apiClient';
import {
  DuplicateRouteAssignmentError,
  rutasService,
} from './rutasService';

vi.mock('../../../lib/apiClient', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../lib/apiClient')>();
  return { ...actual, request: vi.fn() };
});

const mockRequest = vi.mocked(request);

describe('rutasService.assign', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('maps a 409 response to a duplicate-assignment error', async () => {
    const message = 'Esta ruta ya se encuentra asignada a este repartidor.';
    mockRequest.mockRejectedValue(new ApiError(message, 409));

    const ejecucion = rutasService.assign(7, {
      idRepartidor: 5,
      fecha: '2026-12-05T09:30:00.000Z',
    });

    await expect(ejecucion).rejects.toBeInstanceOf(
      DuplicateRouteAssignmentError,
    );
    await expect(ejecucion).rejects.toThrow(message);
  });

  it('keeps non-conflict errors unchanged', async () => {
    const error = new ApiError('No autorizado', 403);
    mockRequest.mockRejectedValue(error);

    await expect(
      rutasService.assign(7, {
        idRepartidor: 5,
        fecha: '2026-12-05T09:30:00.000Z',
      }),
    ).rejects.toBe(error);
  });
});
