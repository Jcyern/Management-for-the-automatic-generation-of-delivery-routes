/**
 * Unit tests for the `rutasService` HTTP contract.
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
const fechaRealizacion = '2026-12-03T10:00:00.000Z';

describe('rutasService.generateRuta', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('envía el idVehiculo en el POST /ruta', async () => {
    mockRequest.mockResolvedValue({ id: 7 } as never);

    await rutasService.generateRuta(['1', '2'], fechaRealizacion, 5, 3);

    expect(mockRequest).toHaveBeenCalledWith('/ruta', {
      method: 'POST',
      body: JSON.stringify({
        pedidosIds: [1, 2],
        fechaRealizacion,
        idLogistico: 5,
        idVehiculo: 3,
      }),
    });
  });

  it('no llama al backend si no hay pedidos seleccionados', async () => {
    await expect(
      rutasService.generateRuta([], fechaRealizacion, 5, 3),
    ).rejects.toThrow('No hay pedidos seleccionados para generar la ruta');
    expect(mockRequest).not.toHaveBeenCalled();
  });

  it('propaga el mensaje de error del backend', async () => {
    mockRequest.mockRejectedValue(
      new ApiError('La ruta supera la capacidad del vehículo', 400),
    );

    await expect(
      rutasService.generateRuta(['1'], fechaRealizacion, 5, 3),
    ).rejects.toThrow('La ruta supera la capacidad del vehículo');
  });
});

describe('rutasService.assign', () => {
  beforeEach(() => {
    vi.resetAllMocks();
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
