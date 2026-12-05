import type { Pedido } from '../../pedidos/types/pedido';

/** Availability of an order for route generation. */
export type EstadoDisponibilidadPedido =
  | 'Disponible'
  | 'En otra ruta'
  | 'En camino'
  | 'Entregado'
  | 'Fallido';

/** Filter values for order availability. */
export type FiltroDisponibilidadPedido =
  | 'todos'
  | 'disponible'
  | 'en_otra_ruta'
  | 'en_camino'
  | 'entregado'
  | 'fallido';

/**
 * Resolves whether an order can be added to a new route.
 *
 * @param pedido Order to inspect.
 * @returns True when the order is pending and not assigned to a route.
 */
export function pedidoDisponibleParaRuta(pedido: Pedido): boolean {
  return pedido.estado === 'pendiente' && pedido.idRuta === null;
}

/**
 * Resolves the availability label shown in the route-order list.
 *
 * @param pedido Order to inspect.
 * @returns A human-readable availability state.
 */
export function obtenerDisponibilidadPedido(
  pedido: Pedido,
): EstadoDisponibilidadPedido {
  if (pedido.estado === 'entregado') return 'Entregado';
  if (pedido.estado === 'fallido') return 'Fallido';
  if (pedido.estado === 'en_ruta') return 'En camino';
  if (pedido.idRuta !== null) return 'En otra ruta';
  return 'Disponible';
}

/**
 * Checks whether an order matches the selected availability filter.
 *
 * @param pedido Order to inspect.
 * @param filtro Selected availability filter.
 * @returns True when the order matches the filter.
 */
export function coincideFiltroDisponibilidad(
  pedido: Pedido,
  filtro: FiltroDisponibilidadPedido,
): boolean {
  if (filtro === 'todos') return true;
  if (filtro === 'disponible') return pedidoDisponibleParaRuta(pedido);
  if (filtro === 'en_camino') return pedido.estado === 'en_ruta';
  if (filtro === 'entregado') return pedido.estado === 'entregado';
  if (filtro === 'fallido') return pedido.estado === 'fallido';

  return pedido.idRuta !== null && pedido.estado === 'pendiente';
}
