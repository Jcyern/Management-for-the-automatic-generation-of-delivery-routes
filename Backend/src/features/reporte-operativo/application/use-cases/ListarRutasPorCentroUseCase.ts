import type {
  ContextoReporte,
  ReporteFiltroInput,
  RutaPorCentroReporte,
} from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import { resolverFiltroReporte } from '../services/resolverFiltroReporte.js';

/**
 * Lists routes filtered by center, date range and order priority.
 */
export class ListarRutasPorCentroUseCase {
  constructor(private readonly repo: ReporteRepositoryPort) {}

  async execute(
    filtro: ReporteFiltroInput,
    contexto: ContextoReporte,
  ): Promise<RutaPorCentroReporte[]> {
    const filtroResuelto = await resolverFiltroReporte(
      this.repo,
      filtro,
      contexto,
    );
    if (!filtroResuelto) return [];

    return this.repo.listarRutasPorCentro(filtroResuelto);
  }
}
