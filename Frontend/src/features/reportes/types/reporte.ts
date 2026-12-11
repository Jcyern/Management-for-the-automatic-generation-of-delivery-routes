import type { Prioridad } from '../../pedidos/types/pedido';

/** Filters shared by every operational report. */
export interface ReporteFilters {
  idCentro?: number;
  fechaDesde?: string;
  fechaHasta?: string;
  prioridad?: Prioridad;
}

/** Route row for the routes-by-center report. */
export interface RutaPorCentroReporte {
  idRuta: number;
  centro: string;
  creador: string;
  fecha: string;
  estado: string;
  cantidadPedidos: number;
  proporcionPedidosTipoEntrega: number;
  zonas: string[];
}

/** One bucket of a report distribution. */
export interface DistribucionReporte {
  etiqueta: string;
  cantidad: number;
  porcentaje: number;
}

/** Distribution of unique orders by delivery type and priority. */
export interface PedidosPorTipoUrgenciaReporte {
  totalPedidos: number;
  porTipo: DistribucionReporte[];
  porPrioridad: DistribucionReporte[];
  tasaIncumplimiento: number;
}

/** Order row for the top non-compliance report. */
export interface TopIncumplimientoReporte {
  idPedido: number;
  destinatario: string;
  idCentro: number;
  centro: string;
  idCoordinador: number;
  coordinador: string;
  zona: string;
  prioridad: Prioridad;
  entregasFallidas: number;
  reprogramaciones: number;
  incumplimientos: number;
  tasaIncumplimiento: number;
}

/** Driver comparison against the average performance of their fleet. */
export interface ComparacionReprogramadorReporte {
  idRepartidor: number;
  repartidor: string;
  idFlota: number;
  flota: string;
  reprogramaciones: number;
  rutasAsignadas: number;
  paradasAsignadas: number;
  paradasEnTiempo: number;
  tasaATiempo: number;
  promedioFlota: number;
  diferencia: number;
}

/** Validated route row for the validated-routes report. */
export interface RutaValidadaReporte {
  idRuta: number;
  centro: string;
  revisor: string;
  fecha: string;
  observaciones: string | null;
  aprobada: boolean;
  cantidadPedidos: number;
}

/** Driver row for the driver-performance report. */
export interface RendimientoRepartidorReporte {
  idRepartidor: number;
  repartidor: string;
  rutasAsignadas: number;
  paradasAsignadas: number;
  paradasEnTiempo: number;
  tasaATiempo: number;
}

/** Delivery type values returned by the comparative report. */
export type TipoPedidoReporte =
  | 'paqueteria'
  | 'perecederos'
  | 'documentos'
  | 'sin_clasificar';

/** One bucket of a comparative distribution. */
export interface DistribucionReporte {
  etiqueta: string;
  cantidad: number;
  porcentaje: number;
}

/** Balance-criterion result for one center. */
export interface CumplimientoCriterioReporte {
  esperado: number;
  actual: number;
  diferencia: number;
  cumple: boolean;
  evaluado: boolean;
}

/** Comparative data for one distribution center. */
export interface ComparativaCentroReporte {
  idCentro: number;
  nombre: string;
  totalPedidos: number;
  totalPedidosEnRuta: number;
  totalRutas: number;
  distribucionZonas: DistribucionReporte[];
  distribucionPrioridades: DistribucionReporte[];
  distribucionTipos: DistribucionReporte[];
  cumplimiento: CumplimientoCriterioReporte;
}
