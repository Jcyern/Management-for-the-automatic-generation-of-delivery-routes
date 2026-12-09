import { AccesoDenegado, RecursoNoEncontrado } from '../../../../shared/domain/DomainError.js';
import type { ContextoPedido, PedidoOutput } from '../dto/PedidoDtos.js';
import { aPedidoOutput } from '../mappers/PedidoMapper.js';
import type { PedidoRepositoryPort } from '../ports/PedidoRepositoryPort.js';

/**
 * Deletes an order when the requester created it or is an administrator.
 *
 * Orders already assigned to a route are protected from non-admin deletion to
 * avoid breaking in-progress routes; administrators may still remove them.
 */
export class EliminarPedidoUseCase {
  private readonly repo: PedidoRepositoryPort;

  constructor(repo: PedidoRepositoryPort) {
    this.repo = repo;
  }

  async execute(
    id: number,
    contexto: ContextoPedido = { idCoordinador: 0, esAdmin: true },
  ): Promise<PedidoOutput> {
    const pedido = await this.repo.buscarPorId(id);
    if (!pedido) {
      throw new RecursoNoEncontrado('Pedido', id);
    }

    if (!contexto.esAdmin && pedido.idCoordinador !== contexto.idCoordinador) {
      throw new AccesoDenegado(
        'Solo el coordinador que creó el pedido puede eliminarlo.',
      );
    }

    if (!contexto.esAdmin && pedido.idRuta !== null) {
      throw new AccesoDenegado(
        'No se puede eliminar un pedido asignado a una ruta. Contacta a un administrador.',
      );
    }

    return aPedidoOutput(await this.repo.eliminar(id));
  }
}
