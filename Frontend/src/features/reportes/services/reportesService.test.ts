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

    const params = new URLSearchParams({
      idCentro: '4',
      fechaDesde: new Date(2026, 0, 1, 0, 0, 0, 0).toISOString(),
      fechaHasta: new Date(2026, 0, 31, 23, 59, 59, 999).toISOString(),
      prioridad: 'urgente',
    });

    expect(mockRequest).toHaveBeenCalledWith(
      `/reportes/rutas-por-centro?${params.toString()}`,
    );
  });

  it('uses the driver-performance endpoint without query parameters', async () => {
    await reportesService.getRendimientoRepartidores();

    expect(mockRequest).toHaveBeenCalledWith(
      '/reportes/rendimiento-repartidores',
    );
  });

  it('builds the non-compliance query with the shared filters', async () => {
    await reportesService.getTopIncumplimiento({
      idCentro: 4,
      fechaDesde: '2026-01-01',
      prioridad: 'urgente',
    });

    const params = new URLSearchParams({
      idCentro: '4',
      fechaDesde: new Date(2026, 0, 1, 0, 0, 0, 0).toISOString(),
      prioridad: 'urgente',
    });

    expect(mockRequest).toHaveBeenCalledWith(
      `/reportes/top-incumplimiento?${params.toString()}`,
    );
  });

  it('builds the reprogrammer comparison query without filters', async () => {
    await reportesService.getComparacionReprogramadores();

    expect(mockRequest).toHaveBeenCalledWith(
      '/reportes/comparacion-reprogramadores',
    );
  });

  it('builds the type-and-urgency distribution query', async () => {
    await reportesService.getPedidosPorTipoUrgencia({
      idCentro: 2,
      fechaDesde: '2026-02-01',
    });

    const params = new URLSearchParams({
      idCentro: '2',
      fechaDesde: new Date(2026, 1, 1, 0, 0, 0, 0).toISOString(),
    });

    expect(mockRequest).toHaveBeenCalledWith(
      `/reportes/pedidos-por-tipo-urgencia?${params.toString()}`,
    );
  });

  it('builds the comparative endpoint with the selected centers', async () => {
    await reportesService.getComparativa([1, 2, 5]);

    expect(mockRequest).toHaveBeenCalledWith(
      '/reportes/comparativa?centros=1%2C2%2C5',
    );
  });
});
