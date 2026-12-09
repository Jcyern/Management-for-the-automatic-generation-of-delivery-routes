export const REPORTE_QUERY_PORT = Symbol('REPORTE_QUERY_PORT');

export interface ReporteQueryPort {
  rutasPorCentro(idCentro: number): Promise<any[]>;
  pedidosMasGestionados(idCentro: number): Promise<any[]>;
  rutasValidadas(idSupervisor: number): Promise<any[]>;
  desempenoRepartidor(idRepartidor: number): Promise<any>;
  topIncumplimiento(): Promise<any[]>;
  comparacionReprogramadores(): Promise<any[]>;
}