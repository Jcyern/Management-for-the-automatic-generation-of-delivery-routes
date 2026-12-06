import type {
  ContextoReporte,
  PedidoMasGestionadoReporte,
  ReporteFiltroInput,
} from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import { resolverFiltroReporte } from '../services/resolverFiltroReporte.js';

/**
 * Lists order counts grouped by zone and priority.
 */
export class ListarPedidosMasGestionadosUseCase {
  constructor(private readonly repo: ReporteRepositoryPort) {}

  async execute(
    filtro: ReporteFiltroInput,
    contexto: ContextoReporte,
  ): Promise<PedidoMasGestionadoReporte[]> {
    const filtroResuelto = await resolverFiltroReporte(
      this.repo,
      filtro,
      contexto,
    );
    if (!filtroResuelto) return [];

    return this.repo.listarPedidosMasGestionados(filtroResuelto);
  }
}
