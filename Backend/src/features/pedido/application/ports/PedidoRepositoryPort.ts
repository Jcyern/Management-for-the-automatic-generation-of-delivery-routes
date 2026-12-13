import type {
  Pedido,
  PrioridadPedido,
  TipoEntregaPedido,
} from '../../domain/Pedido.js';
import type { ListarPedidosFiltro } from '../dto/PedidoDtos.js';

export const PEDIDO_REPOSITORY = Symbol('PEDIDO_REPOSITORY');

/** Fields that identify a duplicate order. */
export interface PedidoDuplicateCriteria {
  idCentro: number;
  idZona: number;
  direccion: string;
  destinatario: string;
  tipoEntrega: TipoEntregaPedido;
  prioridad: PrioridadPedido;
  fechaPrevista: Date;
}

export interface PedidoRepositoryPort {
  guardar(pedido: Pedido): Promise<Pedido>;
  buscarPorId(id: number): Promise<Pedido | null>;
  findDuplicate(data: PedidoDuplicateCriteria): Promise<Pedido | null>;
  listar(filtro?: ListarPedidosFiltro): Promise<Pedido[]>;
  eliminar(id: number): Promise<Pedido>;
}
