import type {
  CentroPedidoPort,
  CentroPedidoResumen,
} from '../ports/CentroPedidoPort.js';

/**
 * Lists the distribution centers where the authenticated user can create
 * orders, together with their available zones.
 */
export class ListarCentrosPedidoUseCase {
  constructor(private readonly centros: CentroPedidoPort) {}

  /**
   * @param idCoordinador Authenticated coordinator identifier.
   * @param esAdmin Whether administrators should receive every center.
   * @returns The authorized centers and their zones.
   */
  execute(
    idCoordinador: number,
    esAdmin: boolean,
  ): Promise<CentroPedidoResumen[]> {
    return this.centros.listarCentrosParaPedidos(idCoordinador, esAdmin);
  }
}
