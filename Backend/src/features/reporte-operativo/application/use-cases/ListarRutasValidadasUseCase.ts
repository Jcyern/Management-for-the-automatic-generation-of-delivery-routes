import type {
  ContextoReporte,
  ReporteFiltroInput,
  RutaValidadaReporte,
} from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import { resolverFiltroReporte } from '../services/resolverFiltroReporte.js';

/**
 * Lists supervisor decisions with reviewer, date and observations.
 */
export class ListarRutasValidadasUseCase {
  constructor(private readonly repo: ReporteRepositoryPort) {}

  async execute(
    filtro: ReporteFiltroInput,
    contexto: ContextoReporte,
  ): Promise<RutaValidadaReporte[]> {
    const filtroResuelto = await resolverFiltroReporte(
      this.repo,
      filtro,
      contexto,
    );
    if (!filtroResuelto) return [];

    return this.repo.listarRutasValidadas(filtroResuelto);
  }
}
