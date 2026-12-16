/**
 * Lifecycle state of a delivery route.
 */
export type EstadoRuta = 'Pendiente' | 'En_Curso' | 'Terminada';

/** Execution state of a route stop. */
export type EstadoParada =
  | 'Pendiente'
  | 'Visitada'
  | 'Fallida'
  | 'Reprogramacion_Solicitada'
  | 'Reprogramada';

/** Result a driver can register for a stop. */
export type EstadoEntrega = 'Entregado' | 'Fallido';

/**
 * Order summary embedded in a route response.
 */
export interface RutaPedidoResumen {
  id: number;
  idCentro: number;
}

/**
 * Distribution center summary linked to a route zone.
 */
export interface RutaCentroResumen {
  id: number;
  nombre?: string;
  latitud?: number | null;
  longitud?: number | null;
}

/**
 * Zone covered by a route.
 */
export interface RutaZona {
  id: number;
  nombre: string;
  centros?: RutaCentroResumen[];
}

/**
 * Delivery driver assignment attached to a route.
 */
export interface RutaAsignacion {
  idRuta?: number;
  idcoordinador?: number;
  idrepartidor: number;
  fecha?: string;
  repartidor?: { idUser: number; nombre: string };
  coordinador?: { idUser: number; nombre: string };
}

/**
 * Supervisor validation attached to a route.
 */
export interface RutaValidacion {
  idSupervisor: number;
  aprobadoRechazado: boolean;
  fecha?: string;
  observaciones?: string | null;
  supervisor?: { idUser: number; nombre: string };
}

/** Supervisor request asking the coordinator to review balance criteria. */
export interface SolicitudCambioRutaPayload {
  cambiarProporcion: boolean;
  cambiarCantidad: boolean;
  cambiarZonas: boolean;
  proporcionSugerida: number | null;
  cantidadSugerida: number | null;
  zonasSugeridasIds: number[];
  observaciones: string | null;
}

/** Order data displayed inside a route stop. */
export interface RutaPedidoDetalle {
  id: number;
  destinatario: string;
  direccion: string;
  prioridad: string;
  tipoEntrega: string;
  estado: string;
  fechaPrevista: string;
  fechaEntrega: string | null;
  idZona: number;
  idCentro: number;
  idCoordinador: number;
  latitud?: number | null;
  longitud?: number | null;
}

/** Stop in a route, including its associated order data. */
export interface RutaParada {
  id: number;
  orden: number;
  estadoEjecucion: EstadoParada | null;
  observacionEntrega: string | null;
  distanciaDesdeAnteriorKm: number | null;
  tiempoEstimadoMin: number | null;
  pedidoAsociados: RutaPedidoDetalle[];
}

/** Geometry of a route as `[latitud, longitud]` pairs ready for Leaflet. */
export interface RutaGeometria {
  geometria: [number, number][];
}

/**
 * Driver execution record attached to a route.
 */
export interface RutaRealizacion {
  idRepartidor: number;
}

/**
 * Vehicle programmed for a route when it was generated.
 */
export interface RutaVehiculo {
  id: number;
  capacidad: number;
  flotaID?: number;
}

/**
 * Represents a delivery route returned by the backend.
 */
export interface Ruta {
  id: number;
  estado: EstadoRuta;
  fechaRealizacion: string;
  cantidadTotalPedidos: number;
  proporcionPedidosTipoEntrega: number;
  idLogistico: number;
  vehiculo?: RutaVehiculo | null;
  logistico?: { id: number; nombre: string };
  pedidos: RutaPedidoResumen[];
  zonasCubiertas: RutaZona[];
  asignada: RutaAsignacion | null;
  validada: RutaValidacion | null;
  realizada: RutaRealizacion | null;
  paradas?: RutaParada[];
}

/** Delivery driver available for route assignment. */
export interface RepartidorOption {
  idUser: number;
  nombre: string;
  centros: { id: number; nombre: string }[];
}

/** Payload accepted by the route assignment endpoint. */
export interface AsignarRutaInput {
  idRepartidor: number;
  fecha: string;
}

/**
 * Payload accepted by the route creation endpoint.
 */
export interface RutaCreateInput {
  pedidosIds: number[];
  fechaRealizacion: string;
  idLogistico: number;
  idVehiculo: number;
}

/**
 * Payload accepted by the route update endpoint.
 */
export interface RutaUpdateInput {
  fechaRealizacion?: string;
  estado?: EstadoRuta;
  proporcionPedidosTipoEntrega?: number;
  cantidadTotalPedidos?: number;
  zonasIds?: number[];
}

/** Payload accepted by the supervisor route-validation endpoint. */
export interface RutaValidacionInput {
  fecha: string;
  observaciones?: string;
  aprobadoRechazado: boolean;
}

/** Payload accepted when a supervisor requests a balance review. */
export interface SolicitudCambioRutaInput {
  cambiarProporcion: boolean;
  cambiarCantidad: boolean;
  cambiarZonas: boolean;
  proporcionSugerida?: number;
  cantidadSugerida?: number;
  zonasSugeridasIds?: number[];
  observaciones?: string;
}

/** Payload accepted when a driver closes a route stop. */
export interface RegistrarEntregaInput {
  estado: EstadoEntrega;
  fechaEntrega?: string;
  observacion?: string;
}
