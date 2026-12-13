import type {
  ContextoReporte,
  RendimientoRepartidorReporte,
  ReporteFiltroInput,
} from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import { calcularRendimientoRepartidores } from '../services/calcularRendimientoRepartidores.js';
import { resolverFiltroReporte } from '../services/resolverFiltroReporte.js';

/**
 * Calculates driver performance using on-time stops divided by assigned
 * stops. A stop is on time only when all of its filtered orders were
 * delivered by their expected date.
 */
export class ObtenerRendimientoRepartidoresUseCase {
  constructor(private readonly repo: ReporteRepositoryPort) {}

  async execute(
    filtro: ReporteFiltroInput,
    contexto: ContextoReporte,
  ): Promise<RendimientoRepartidorReporte[]> {
    const filtroResuelto = await resolverFiltroReporte(
      this.repo,
      filtro,
      contexto,
    );
    if (!filtroResuelto) return [];

    const rutas = await this.repo.listarRutasParaRendimiento(filtroResuelto);

    return calcularRendimientoRepartidores(
      rutas,
      filtroResuelto.prioridad,
    ).map((fila) => ({
      idRepartidor: fila.idRepartidor,
      repartidor: fila.repartidor,
      rutasAsignadas: fila.rutasAsignadas,
      paradasAsignadas: fila.paradasAsignadas,
      paradasEnTiempo: fila.paradasEnTiempo,
      tasaATiempo: fila.tasaATiempo,
    }));
  }
}
