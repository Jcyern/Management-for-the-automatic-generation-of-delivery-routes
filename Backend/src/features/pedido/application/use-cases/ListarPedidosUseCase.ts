import type {
  ContextoPedido,
  ListarPedidosFiltro,
  PedidoOutput,
} from '../dto/PedidoDtos.js';
import { aPedidoOutput } from '../mappers/PedidoMapper.js';
import type { CentroPedidoPort } from '../ports/CentroPedidoPort.js';
import type { PedidoRepositoryPort } from '../ports/PedidoRepositoryPort.js';

/**
 * Lists orders scoped to the centers the authenticated user may access.
 *
 * Coordinators and supervisors only receive orders belonging to their
 * authorized centers. An empty scope yields an empty list instead of an error,
 * while administrators are not filtered.
 */
export class ListarPedidosUseCase {
  private readonly repo: PedidoRepositoryPort;
  private readonly centros: CentroPedidoPort;

  constructor(repo: PedidoRepositoryPort, centros: CentroPedidoPort) {
    this.repo = repo;
    this.centros = centros;
  }

  async execute(
    filtro: ListarPedidosFiltro = {},
    contexto: ContextoPedido = { idCoordinador: 0, esAdmin: true },
  ): Promise<PedidoOutput[]> {
    if (!contexto.esAdmin) {
      const ids = await this.centros.listarCentrosAutorizados(
        contexto.idCoordinador,
        contexto.esAdmin,
        contexto.rol,
      );
      if (ids.length === 0) return [];
      filtro = { ...filtro, idCentros: ids };
    }

    const pedidos = await this.repo.listar(filtro);
    return pedidos.map(aPedidoOutput);
  }
}
