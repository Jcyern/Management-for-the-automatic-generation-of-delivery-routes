import type {
  CentroDelPedido,
  CoordinadorDelPedido,
  EstadoPedidoDominio,
  PrioridadPedido,
  TipoEntregaPedido,
} from '../../domain/Pedido.js';

/** Data accepted when creating an order. */
export interface CrearPedidoInput {
  prioridad?: PrioridadPedido;
  tipoEntrega?: TipoEntregaPedido;
  destinatario: string;
  direccion: string;
  idCentro: number;
  idZona: number;
  idParada?: number;
  idRuta?: number;
  fechaPrevista?: Date;
}

/** Data accepted when updating an order. */
export interface ActualizarPedidoInput {
  prioridad?: PrioridadPedido;
  tipoEntrega?: TipoEntregaPedido;
  destinatario?: string;
  direccion?: string;
  idCentro?: number;
  idZona?: number;
  idParada?: number;
  idRuta?: number;
  fechaPrevista?: Date;
  estado?: EstadoPedidoDominio;
}

/** Identity and scope of the user running the operation. */
export interface ContextoPedido {
  idCoordinador: number;
  esAdmin: boolean;
  rol?: 'logistico' | 'supervisor' | 'administrador';
}

export interface ListarPedidosFiltro {
  estado?: EstadoPedidoDominio;
  tipoEntrega?: TipoEntregaPedido;
  prioridad?: PrioridadPedido;
  idZona?: number;
  idCentros?: number[];
}

export interface PedidoOutput {
  id: number;
  prioridad: PrioridadPedido;
  tipoEntrega: TipoEntregaPedido;
  fechaPrevista: Date;
  fechaEntrega: Date | null;
  estado: EstadoPedidoDominio;
  destinatario: string;
  direccion: string;
  latitud: number | null;
  longitud: number | null;
  idParada: number | null;
  idCentro: number;
  idCoordinador: number;
  idRuta: number | null;
  idZona: number;
  centro: CentroDelPedido;
  coordinador: CoordinadorDelPedido;
}
