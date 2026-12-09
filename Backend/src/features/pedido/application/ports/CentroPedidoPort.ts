export const CENTRO_PEDIDO_PORT = Symbol('CENTRO_PEDIDO_PORT');

/** Center and zones a user can use when creating orders. */
/** Effective role used to choose the center relation to query. */
export type RolCentroPedido = 'logistico' | 'supervisor' | 'administrador';

export interface CentroPedidoResumen {
  id: number;
  nombre: string;
  zonas: { id: number; nombre: string }[];
}

/**
 * Authorization and geographic consistency queries that the Pedido context
 * needs about distribution centers and their zones.
 */
export interface CentroPedidoPort {
  /**
   * Indicates whether the coordinator can create orders in the given center.
   *
   * @param idCentro Target distribution center.
   * @param idCoordinador Authenticated coordinator.
   */
  puedeCrearPedidos(idCentro: number, idCoordinador: number): Promise<boolean>;

  /**
   * Indicates whether a zone is covered by a distribution center.
   *
   * @param idZona Order zone.
   * @param idCentro Order distribution center.
   */
  zonaPerteneceAlCentro(idZona: number, idCentro: number): Promise<boolean>;

  /**
   * Lists the centers where the user can create orders, with their zones.
   *
   * @param idCoordinador Authenticated coordinator.
   * @param esAdmin Administrators receive every center.
   */
  listarCentrosParaPedidos(
    idCoordinador: number,
    esAdmin: boolean,
  ): Promise<CentroPedidoResumen[]>;

  /**
   * Lists the ids of every center the user may read or operate on.
   *
   * Coordinators are scoped by `centrosCrearRuta`, while supervisors are
   * scoped by `centrosValidarRuta`. Administrators receive every center.
   *
   * @param idUsuario Authenticated user.
   * @param esAdmin Whether the user is an administrator.
   */
  listarCentrosAutorizados(
    idUsuario: number,
    esAdmin: boolean,
    rol?: RolCentroPedido,
  ): Promise<number[]>;

  /**
   * Indicates whether the user may read or operate on a specific center.
   *
   * @param idCentro Target distribution center.
   * @param idUsuario Authenticated user.
   * @param esAdmin Whether the user is an administrator.
   */
  puedeAccederAlCentro(
    idCentro: number,
    idUsuario: number,
    esAdmin: boolean,
    rol?: RolCentroPedido,
  ): Promise<boolean>;
}
