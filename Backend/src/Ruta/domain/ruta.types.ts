export const ESTADOS_RUTA = [
  'Pendiente',
  'En_Curso',
  'Terminada',
  'Cancelada',
] as const;

export type EstadoRuta = (typeof ESTADOS_RUTA)[number];

export type CriterioRuta = 'distancia' | 'tiempo';

/** Datos mínimos de pedido que la regla de generación necesita. */
export interface PedidoGeneracion {
  id: number;
  idZona: number;
  idCentro: number;
  idRuta: number | null;
  tipoEntrega: string;
  latitud: number | null;
  longitud: number | null;
}

export interface ParadaPlan {
  pedidoId: number;
  orden: number;
  distanciaDesdeAnteriorKm: number;
  tiempoEstimadoMin: number;
}

/* Read models: lo que cruza el puerto hacia el servicio/controlador.
 * Mantienen la forma que ya expone la API para no romper el contrato. */
export interface RutaResumenReadModel {
  id: number;
  estado: EstadoRuta;
  fechaRealizacion: Date;
  proporcionPedidosTipoEntrega: number;
  cantidadTotalPedidos: number;
  idLogistico: number;
  idReporte: number | null;
  logistico?: unknown;
  zonasCubiertas?: unknown[];
  asignada?: unknown;
  validada?: unknown;
  creadoPorOtroCoordinador?: boolean;
}

export interface RutaDetalleReadModel extends RutaResumenReadModel {
  pedidos?: unknown[];
  paradas?: unknown[];
  realizada?: unknown;
}

export interface RutaCreadaReadModel {
  id: number;
  estado: EstadoRuta;
  fechaRealizacion: Date;
  proporcionPedidosTipoEntrega: number;
  cantidadTotalPedidos: number;
  idLogistico: number;
  idReporte: number | null;
  logistico: unknown;
  zonasCubiertas: unknown[];
  pedidos: unknown[];
  paradas: unknown[];
}

export interface RutaEstadoInfo {
  id: number;
  estado: EstadoRuta;
  idLogistico: number;
  asignada: { idrepartidor: number } | null;
  validada: { aprobadoRechazado: boolean } | null;
  realizada: { idRepartidor: number } | null;
  pedidosCount: number;
  paradasCount: number;
}