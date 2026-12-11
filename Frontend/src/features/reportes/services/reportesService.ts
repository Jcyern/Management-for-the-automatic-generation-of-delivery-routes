import { request } from '../../../lib/apiClient';
import type {
  ComparacionReprogramadorReporte,
  ComparativaCentroReporte,
  PedidosPorTipoUrgenciaReporte,
  RendimientoRepartidorReporte,
  ReporteFilters,
  RutaPorCentroReporte,
  RutaValidadaReporte,
  TopIncumplimientoReporte,
} from '../types/reporte';
import { finDiaIso, inicioDiaIso } from '../utils/fechasReporte';

function buildQuery(filters: ReporteFilters): string {
  const params = new URLSearchParams();

  if (filters.idCentro !== undefined) {
    params.set('idCentro', String(filters.idCentro));
  }
  if (filters.fechaDesde) {
    params.set('fechaDesde', inicioDiaIso(filters.fechaDesde));
  }
  if (filters.fechaHasta) {
    params.set('fechaHasta', finDiaIso(filters.fechaHasta));
  }
  if (filters.prioridad) params.set('prioridad', filters.prioridad);

  const query = params.toString();
  return query ? `?${query}` : '';
}

/**
 * Service for the operational report endpoints.
 */
export const reportesService = {
  /**
   * Retrieves routes grouped by center and their creation data.
   *
   * @param filters Optional center, date range and priority filters.
   * @returns The matching routes.
   */
  getRutasPorCentro(
    filters: ReporteFilters = {},
  ): Promise<RutaPorCentroReporte[]> {
    return request<RutaPorCentroReporte[]>(
      `/reportes/rutas-por-centro${buildQuery(filters)}`,
    );
  },

  /**
   * Retrieves the distribution of unique orders by delivery type and urgency.
   *
   * @param filters Optional center and date range filters.
   * @returns The distribution and non-compliance rate.
   */
  getPedidosPorTipoUrgencia(
    filters: ReporteFilters = {},
  ): Promise<PedidosPorTipoUrgenciaReporte> {
    return request<PedidosPorTipoUrgenciaReporte>(
      `/reportes/pedidos-por-tipo-urgencia${buildQuery(filters)}`,
    );
  },

  /**
   * Retrieves the top ten orders by non-compliance rate.
   *
   * @param filters Optional center, date range and priority filters.
   * @returns The ranked order rows.
   */
  getTopIncumplimiento(
    filters: ReporteFilters = {},
  ): Promise<TopIncumplimientoReporte[]> {
    return request<TopIncumplimientoReporte[]>(
      `/reportes/top-incumplimiento${buildQuery(filters)}`,
    );
  },

  /**
   * Retrieves reprogramming requesters compared with their fleet average.
   *
   * @param filters Optional center, date range and priority filters.
   * @returns The driver comparison rows.
   */
  getComparacionReprogramadores(
    filters: ReporteFilters = {},
  ): Promise<ComparacionReprogramadorReporte[]> {
    return request<ComparacionReprogramadorReporte[]>(
      `/reportes/comparacion-reprogramadores${buildQuery(filters)}`,
    );
  },

  /**
   * Retrieves supervisor validations with reviewer and observations.
   *
   * @param filters Optional center, date range and priority filters.
   * @returns The matching validated routes.
   */
  getRutasValidadas(
    filters: ReporteFilters = {},
  ): Promise<RutaValidadaReporte[]> {
    return request<RutaValidadaReporte[]>(
      `/reportes/rutas-validadas${buildQuery(filters)}`,
    );
  },

  /**
   * Retrieves driver on-time performance.
   *
   * @param filters Optional center, date range and priority filters.
   * @returns The driver performance rows.
   */
  getRendimientoRepartidores(
    filters: ReporteFilters = {},
  ): Promise<RendimientoRepartidorReporte[]> {
    return request<RendimientoRepartidorReporte[]>(
      `/reportes/rendimiento-repartidores${buildQuery(filters)}`,
    );
  },

  /**
   * Retrieves a side-by-side comparison for the selected centers.
   *
   * @param centros Distribution center identifiers to compare.
   * @returns Comparative distributions and balance results.
   */
  getComparativa(
    centros: number[],
  ): Promise<ComparativaCentroReporte[]> {
    const params = new URLSearchParams({
      centros: centros.join(','),
    });
    return request<ComparativaCentroReporte[]>(
      `/reportes/comparativa?${params.toString()}`,
    );
  },
};
