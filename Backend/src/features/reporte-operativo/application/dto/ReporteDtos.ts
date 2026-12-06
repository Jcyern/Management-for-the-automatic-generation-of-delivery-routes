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

/** Aggregated order row for the most-managed-orders report. */
export interface PedidoMasGestionadoReporte {
  zona: string;
  prioridad: PrioridadPedido;
  cantidad: number;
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
  paradas: ParadaRendimientoDatos[];
}
