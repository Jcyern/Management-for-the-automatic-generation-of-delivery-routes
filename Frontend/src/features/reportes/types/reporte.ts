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

/** Aggregated order row for the most-managed-orders report. */
export interface PedidoMasGestionadoReporte {
  zona: string;
  prioridad: Prioridad;
  cantidad: number;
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
