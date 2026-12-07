import type {
  ContextoReporte,
  RendimientoRepartidorReporte,
  ReporteFiltroInput,
} from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import { resolverFiltroReporte } from '../services/resolverFiltroReporte.js';

interface AcumuladoRepartidor {
  idRepartidor: number;
  repartidor: string;
  rutasAsignadas: number;
  paradasAsignadas: number;
  paradasEnTiempo: number;
}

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
    const acumulados = new Map<number, AcumuladoRepartidor>();

    for (const ruta of rutas) {
      const acumulado = acumulados.get(ruta.idRepartidor) ?? {
        idRepartidor: ruta.idRepartidor,
        repartidor: ruta.repartidor,
        rutasAsignadas: 0,
        paradasAsignadas: 0,
        paradasEnTiempo: 0,
      };

      acumulado.rutasAsignadas += 1;

      for (const parada of ruta.paradas) {
        const pedidos = filtroResuelto.prioridad
          ? parada.pedidos.filter(
              (pedido) => pedido.prioridad === filtroResuelto.prioridad,
            )
          : parada.pedidos;

        if (filtroResuelto.prioridad && pedidos.length === 0) continue;

        acumulado.paradasAsignadas += 1;

        const paradaEnTiempo =
          pedidos.length > 0 &&
          pedidos.every(
            (pedido) =>
              pedido.estado === 'entregado' &&
              pedido.fechaEntrega !== null &&
              pedido.fechaEntrega <= pedido.fechaPrevista,
          );

        if (paradaEnTiempo) acumulado.paradasEnTiempo += 1;
      }

      acumulados.set(ruta.idRepartidor, acumulado);
    }

    return [...acumulados.values()]
      .map((acumulado) => ({
        ...acumulado,
        tasaATiempo:
          acumulado.paradasAsignadas === 0
            ? 0
            : Math.round(
                (acumulado.paradasEnTiempo /
                  acumulado.paradasAsignadas) *
                  10000,
              ) / 100,
      }))
      .sort((a, b) => b.tasaATiempo - a.tasaATiempo);
  }
}
