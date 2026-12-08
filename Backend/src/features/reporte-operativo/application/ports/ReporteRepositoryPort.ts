import type {
  CentroComparativaDatos,
  PedidoIncumplimientoDatos,
  PedidoMasGestionadoReporte,
  ReporteFiltro,
  ReprogramadorDatos,
  RutaPorCentroReporte,
  RutaRendimientoDatos,
  RutaValidadaReporte,
} from '../dto/ReporteDtos.js';

export const REPORTE_REPOSITORY = Symbol('REPORTE_REPOSITORY');

/** Persistence operations required by the operational reports. */
export interface ReporteRepositoryPort {
  findCentrosAutorizados(userId: number): Promise<number[]>;
  listarRutasPorCentro(
    filtro: ReporteFiltro,
  ): Promise<RutaPorCentroReporte[]>;
  listarPedidosMasGestionados(
    filtro: ReporteFiltro,
  ): Promise<PedidoMasGestionadoReporte[]>;
  listarIncumplimientos(
    filtro: ReporteFiltro,
  ): Promise<PedidoIncumplimientoDatos[]>;
  listarReprogramadores(
    filtro: ReporteFiltro,
  ): Promise<ReprogramadorDatos[]>;
  listarRutasValidadas(
    filtro: ReporteFiltro,
  ): Promise<RutaValidadaReporte[]>;
  listarRutasParaRendimiento(
    filtro: ReporteFiltro,
  ): Promise<RutaRendimientoDatos[]>;
  obtenerDatosComparativa(
    idCentros: number[],
  ): Promise<CentroComparativaDatos[]>;
}
