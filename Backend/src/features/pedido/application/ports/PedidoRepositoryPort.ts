import type { Pedido } from '../../domain/Pedido.js';
import type { ListarPedidosFiltro } from '../dto/PedidoDtos.js';

export const PEDIDO_REPOSITORY = Symbol('PEDIDO_REPOSITORY');

export interface PedidoRepositoryPort {
  guardar(pedido: Pedido): Promise<Pedido>;
  buscarPorId(id: number): Promise<Pedido | null>;
  listar(filtro?: ListarPedidosFiltro): Promise<Pedido[]>;
  eliminar(id: number): Promise<Pedido>;
}
