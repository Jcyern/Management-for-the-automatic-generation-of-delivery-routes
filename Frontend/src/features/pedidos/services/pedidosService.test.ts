/**
 * Unit tests for duplicate-order handling in `pedidosService`.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, request } from '../../../lib/apiClient';
import { DuplicatePedidoError, pedidosService } from './pedidosService';

vi.mock('../../../lib/apiClient', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../lib/apiClient')>();
  return { ...actual, request: vi.fn() };
});

const mockRequest = vi.mocked(request);

const createInput = {
  destinatario: 'Ana Pérez',
  direccion: 'Calle 23 #10',
  centroId: 1,
  zonaId: 10,
  tipoEntrega: 'paqueteria' as const,
  prioridad: 'media' as const,
};

describe('pedidosService duplicate handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('maps a 409 response when creating an order', async () => {
    const message = 'Ya existe un pedido con estos datos.';
    mockRequest.mockRejectedValue(new ApiError(message, 409));

    const ejecucion = pedidosService.create(createInput);

    await expect(ejecucion).rejects.toBeInstanceOf(DuplicatePedidoError);
    await expect(ejecucion).rejects.toThrow(message);
  });

  it('maps a 409 response when updating an order', async () => {
    const message = 'Ya existe un pedido con estos datos.';
    mockRequest.mockRejectedValue(new ApiError(message, 409));

    const ejecucion = pedidosService.update('1', { prioridad: 'urgente' });

    await expect(ejecucion).rejects.toBeInstanceOf(DuplicatePedidoError);
    await expect(ejecucion).rejects.toThrow(message);
  });

  it('keeps non-conflict errors unchanged', async () => {
    const error = new ApiError('No autorizado', 403);
    mockRequest.mockRejectedValue(error);

    await expect(pedidosService.create(createInput)).rejects.toBe(error);
  });
});
