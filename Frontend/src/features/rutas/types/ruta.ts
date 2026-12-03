/**
 * Lifecycle state of a delivery route.
 */
export type EstadoRuta = 'Pendiente' | 'En_Curso' | 'Terminada';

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
}

/**
 * Driver execution record attached to a route.
 */
export interface RutaRealizacion {
  idRepartidor: number;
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
  logistico?: { id: number; nombre: string };
  pedidos: RutaPedidoResumen[];
  zonasCubiertas: RutaZona[];
  asignada: RutaAsignacion | null;
  validada: RutaValidacion | null;
  realizada: RutaRealizacion | null;
}

/** Delivery driver available for route assignment. */
export interface RepartidorOption {
  idUser: number;
  nombre: string;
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
}
