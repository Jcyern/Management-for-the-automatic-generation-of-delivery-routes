/**
 * Type of delivery for an order.
 */
export type TipoEntrega = 'paqueteria' | 'documentos' | 'perecederos';

/**
 * Priority level assigned to an order.
 */
export type Prioridad = 'baja' | 'media' | 'urgente';

/**
 * Lifecycle state of an order.
 */
export type EstadoPedido =
  | 'pendiente'
  | 'en_ruta'
  | 'entregado'
  | 'fallido';

/**
 * Represents a delivery order in the system.
 */
export interface Pedido {
  /** Unique identifier. */
  id: string;

  /** Distribution center the order belongs to. */
  centroId: number;

  /** Distribution center name. */
  centroNombre: string;

  /** Zone within the distribution center. */
  zonaId: number;

  /** Type of delivery. */
  tipoEntrega: TipoEntrega;

  /** Priority level. */
  prioridad: Prioridad;

  /** Current lifecycle state. */
  estado: EstadoPedido;

  /** Route currently containing the order, if any. */
  idRuta: number | null;

  /** Delivery address. */
  direccion: string;

  /** Recipient name. */
  destinatario: string;

  /** Identifier of the coordinator who created the order. */
  idCoordinador: number;

  /** Coordinador who created the order. */
  creadoPor: string;

  /** ISO date when the order is expected to be delivered. */
  fechaPrevista: string;

  /** ISO date when the order was actually delivered, if any. */
  fechaEntrega: string | null;

  /** Latitude resolved by geocoding, if available. */
  latitud: number | null;

  /** Longitude resolved by geocoding, if available. */
  longitud: number | null;
}

/**
 * Filters available for the orders list.
 */
export interface PedidoFilters {
  tipoEntrega?: TipoEntrega;
  prioridad?: Prioridad;
  estado?: EstadoPedido;
  centroId?: number;
  zonaId?: number;
  search?: string;
}

/**
 * Center and zones where the authenticated user can create orders.
 */
export interface CentroPedidoOption {
  id: number;
  nombre: string;
  zonas: { id: number; nombre: string }[];
}

/**
 * Payload accepted by the create order endpoint.
 */
export interface PedidoCreateInput {
  destinatario: string;
  direccion: string;
  centroId: number;
  zonaId: number;
  tipoEntrega: TipoEntrega;
  prioridad: Prioridad;

  /** Optional ISO datetime. The backend derives it from the priority when omitted. */
  fechaPrevista?: string;
}

/**
 * Payload accepted by the update order endpoint.
 */
export interface PedidoUpdateInput {
  destinatario?: string;
  direccion?: string;
  centroId?: number;
  zonaId?: number;
  tipoEntrega?: TipoEntrega;
  prioridad?: Prioridad;

  /** Optional ISO datetime. */
  fechaPrevista?: string;
}
