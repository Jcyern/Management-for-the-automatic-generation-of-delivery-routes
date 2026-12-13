import type {
  EstadoPedidoDominio,
  PrioridadPedido,
} from '../../../pedido/domain/Pedido.js';

/** Identity and scope of the user requesting a report. */
export interface ContextoReporte {
  idUsuario: number;
  esAdmin: boolean;
}

/** Filters received by the report use cases. */
export interface ReporteFiltroInput {
  idCentro?: number;
  fechaDesde?: Date;
  fechaHasta?: Date;
  prioridad?: PrioridadPedido;
}

/** Filters resolved against the centers the user may access. */
export interface ReporteFiltro {
  idCentros?: number[];
  fechaDesde?: Date;
  fechaHasta?: Date;
  prioridad?: PrioridadPedido;
}

/** Route row for the routes-by-center report. */
export interface RutaPorCentroReporte {
  idRuta: number;
  centro: string;
  creador: string;
  fecha: Date;
  estado: string;
  cantidadPedidos: number;
  proporcionPedidosTipoEntrega: number;
  zonas: string[];
}

/** Raw order data used to calculate the non-compliance ranking. */
export interface PedidoIncumplimientoDatos {
  idPedido: number;
  destinatario: string;
  idCentro: number;
  centro: string;
  idCoordinador: number;
  coordinador: string;
  zona: string;
  prioridad: PrioridadPedido;
  entregasFallidas: number;
  reprogramaciones: number;
}

/** Order row for the top non-compliance report. */
export interface TopIncumplimientoReporte
  extends PedidoIncumplimientoDatos {
  incumplimientos: number;
  tasaIncumplimiento: number;
}

/** Raw driver data used to compare reprogramming requesters. */
export interface ReprogramadorDatos {
  idRepartidor: number;
  repartidor: string;
  idFlota: number;
  flota: string;
  reprogramaciones: number;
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
  fecha: Date;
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

/** Stop data used to calculate driver performance. */
export interface ParadaRendimientoDatos {
  id: number;
  pedidos: PedidoRendimientoDatos[];
}

/** Order data attached to a stop in the driver-performance report. */
export interface PedidoRendimientoDatos {
  id: number;
  estado: EstadoPedidoDominio;
  prioridad: PrioridadPedido;
  fechaPrevista: Date;
  fechaEntrega: Date | null;
}

/** Assigned route data used to calculate driver performance. */
export interface RutaRendimientoDatos {
  idRuta: number;
  idRepartidor: number;
  repartidor: string;
  idFlota: number;
  flota: string;
  paradas: ParadaRendimientoDatos[];
}

/** Delivery type values used by the comparative report. */
export type TipoPedidoReporte =
  | 'paqueteria'
  | 'perecederos'
  | 'documentos'
  | 'sin_clasificar';

/** One bucket of a distribution grouped by a report dimension. */
export interface DistribucionReporte {
  etiqueta: string;
  cantidad: number;
  porcentaje: number;
}

/** Raw order data required to build the type and urgency distribution. */
export interface PedidoDistribucionDatos {
  tipoEntrega: TipoPedidoReporte;
  prioridad: PrioridadPedido;
  estado: EstadoPedidoDominio;
  tieneReprogramacion: boolean;
}

/** Distribution of unique orders by delivery type and priority. */
export interface PedidosPorTipoUrgenciaReporte {
  totalPedidos: number;
  porTipo: DistribucionReporte[];
  porPrioridad: DistribucionReporte[];
  tasaIncumplimiento: number;
}

/** Balance-criterion result for a center. */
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

/** Raw order data required to build the comparative report. */
export interface PedidoComparativaDatos {
  idZona: number;
  zona: string;
  prioridad: PrioridadPedido;
  tipoEntrega: TipoPedidoReporte;
  idRuta: number | null;
}

/** Raw route balance data required to build the comparative report. */
export interface RutaComparativaDatos {
  proporcionPedidosTipoEntrega: number;
  cantidadTotalPedidos: number;
}

/** Raw center data required to build the comparative report. */
export interface CentroComparativaDatos {
  idCentro: number;
  nombre: string;
  pedidos: PedidoComparativaDatos[];
  rutas: RutaComparativaDatos[];
}
