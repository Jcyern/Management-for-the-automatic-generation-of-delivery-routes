import { AccesoDenegado, RecursoNoEncontrado } from '../../../../shared/domain/DomainError.js';
import type { ContextoPedido, PedidoOutput } from '../dto/PedidoDtos.js';
import { aPedidoOutput } from '../mappers/PedidoMapper.js';
import type { CentroPedidoPort } from '../ports/CentroPedidoPort.js';
import type { PedidoRepositoryPort } from '../ports/PedidoRepositoryPort.js';

/**
 * Retrieves a single order after verifying the user belongs to its center.
 *
 * A direct request for an order outside the authorized center scope is rejected
 * with a forbidden error, unlike list queries which simply return less data.
 */
export class ObtenerPedidoUseCase {
  private readonly repo: PedidoRepositoryPort;
  private readonly centros: CentroPedidoPort;

  constructor(repo: PedidoRepositoryPort, centros: CentroPedidoPort) {
    this.repo = repo;
    this.centros = centros;
  }

  async execute(
    id: number,
    contexto: ContextoPedido = { idCoordinador: 0, esAdmin: true },
  ): Promise<PedidoOutput> {
    const pedido = await this.repo.buscarPorId(id);
    if (!pedido) {
      throw new RecursoNoEncontrado('Pedido', id);
    }

    const autorizado = await this.centros.puedeAccederAlCentro(
      pedido.idCentro,
      contexto.idCoordinador,
      contexto.esAdmin,
      contexto.rol,
    );
    if (!autorizado) {
      throw new AccesoDenegado(
        'No estás autorizado para consultar pedidos de este centro de distribución.',
      );
    }

    return aPedidoOutput(pedido);
  }
}
