import { beforeEach, describe, expect, it, vi } from 'vitest';
import { request } from '../../../lib/apiClient';
import { reportesService } from './reportesService';

vi.mock('../../../lib/apiClient', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../lib/apiClient')>();
  return { ...actual, request: vi.fn() };
});

const mockRequest = vi.mocked(request);

describe('reportesService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequest.mockResolvedValue([]);
  });

  it('builds the route-by-center query with all filters', async () => {
    await reportesService.getRutasPorCentro({
      idCentro: 4,
      fechaDesde: '2026-01-01',
      fechaHasta: '2026-01-31',
      prioridad: 'urgente',
    });

    expect(mockRequest).toHaveBeenCalledWith(
      '/reportes/rutas-por-centro?idCentro=4&fechaDesde=2026-01-01&fechaHasta=2026-01-31&prioridad=urgente',
    );
  });

  it('uses the driver-performance endpoint without query parameters', async () => {
    await reportesService.getRendimientoRepartidores();

    expect(mockRequest).toHaveBeenCalledWith(
      '/reportes/rendimiento-repartidores',
    );
  });

  it('builds the comparative endpoint with the selected centers', async () => {
    await reportesService.getComparativa([1, 2, 5]);

    expect(mockRequest).toHaveBeenCalledWith(
      '/reportes/comparativa?centros=1%2C2%2C5',
    );
  });
});
