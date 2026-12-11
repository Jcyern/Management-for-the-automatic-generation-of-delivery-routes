export const ESTADOS_RUTA = ['Pendiente', 'En_Curso', 'Terminada'] as const;

export type EstadoRuta = (typeof ESTADOS_RUTA)[number];

/** Stop execution states exposed by the delivery workflow. */
export const ESTADOS_PARADA = [
  'Pendiente',
  'Visitada',
  'Fallida',
  'Reprogramacion_Solicitada',
  'Reprogramada',
] as const;

export type EstadoParada = (typeof ESTADOS_PARADA)[number];

/** Delivery results a driver can register for a stop. */
export const ESTADOS_ENTREGA = ['Entregado', 'Fallido'] as const;

export type EstadoEntrega = (typeof ESTADOS_ENTREGA)[number];

export const CRITERIOS_PLANIFICACION = ['distancia', 'tiempo'] as const;

export type CriterioPlanificacion = (typeof CRITERIOS_PLANIFICACION)[number];

/** Marker used to distinguish a balance-review request from free-text observations. */
export const PREFIJO_SOLICITUD_CAMBIO_RUTA = '[SOLICITUD_AJUSTE_RUTA]';

/** Supervisor request to review the balance criteria of an existing route. */
export interface SolicitudCambioRutaPayload {
  cambiarProporcion: boolean;
  cambiarCantidad: boolean;
  cambiarZonas: boolean;
  proporcionSugerida: number | null;
  cantidadSugerida: number | null;
  zonasSugeridasIds: number[];
  observaciones: string | null;
}

export interface CoordenadasRuta {
  latitud: number;
  longitud: number;
}

export interface CostoZonas {
  origen: number;
  destino: number;
  costo: number;
  distanciaKm: number;
  tiempoMin: number;
}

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

/* Read models: lo que cruza el puerto hacia los casos de uso/controlador.
 * Mantienen la forma que expone la API desde el PR #73 para no romper el
 * contrato HTTP. */
export interface RutaResumenReadModel {
  id: number;
  estado: EstadoRuta;
  fechaRealizacion: Date;
  proporcionPedidosTipoEntrega: number;
  cantidadTotalPedidos: number;
  idLogistico: number;
  idReporte: number | null;
  vehiculo?: { id: number; capacidad: number; flotaID: number } | null;
  logistico?: unknown;
  zonasCubiertas?: unknown[];
  pedidos?: unknown[];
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
  vehiculo: { id: number; capacidad: number; flotaID: number } | null;
  logistico: unknown;
  zonasCubiertas: unknown[];
  pedidos: unknown[];
  paradas: unknown[];
}

export interface RutaEstadoInfo {
  id: number;
  estado: EstadoRuta;
  idLogistico: number;
  idVehiculo: number | null;
  asignada: { idrepartidor: number } | null;
  validada: {
    idSupervisor: number;
    aprobadoRechazado: boolean;
  } | null;
  realizada: { idRepartidor: number } | null;
  pedidosCount: number;
  paradasCount: number;
  paradasPendientes: number;
}

/** Stop and assignment data required before registering a delivery. */
export interface ParadaParaEntrega {
  idRuta: number;
  estadoRuta: EstadoRuta;
  idRepartidorAsignado: number | null;
  parada: {
    id: number;
    estadoEjecucion: EstadoParada | null;
    pedidos: number[];
  };
}

/** Fields persisted when a driver closes a stop. */
export interface RegistrarEntregaData {
  idRuta: number;
  idParada: number;
  estado: EstadoEntrega;
  fechaEntrega: Date;
  observacion: string | null;
}
