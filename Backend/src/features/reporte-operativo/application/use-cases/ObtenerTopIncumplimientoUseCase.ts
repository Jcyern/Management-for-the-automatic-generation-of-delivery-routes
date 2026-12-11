import type {
  ContextoReporte,
  ReporteFiltroInput,
  TopIncumplimientoReporte,
} from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import { resolverFiltroReporte } from '../services/resolverFiltroReporte.js';

const LIMITE_TOP_INCUMPLIMIENTO = 10;

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/**
 * Builds the top ten orders with the highest non-compliance rate.
 *
 * The rate uses failed or reprogrammed deliveries as the numerator and the
 * estimated number of delivery attempts as the denominator. Every order has
 * its initial attempt plus one attempt per reprogramming request.
 */
export class ObtenerTopIncumplimientoUseCase {
  constructor(private readonly repo: ReporteRepositoryPort) {}

  async execute(
    filtro: ReporteFiltroInput,
    contexto: ContextoReporte,
  ): Promise<TopIncumplimientoReporte[]> {
    const filtroResuelto = await resolverFiltroReporte(
      this.repo,
      filtro,
      contexto,
    );
    if (!filtroResuelto) return [];

    const pedidos = await this.repo.listarIncumplimientos(filtroResuelto);

    return pedidos
      .map((pedido) => {
        const incumplimientos =
          pedido.entregasFallidas + pedido.reprogramaciones;
        const oportunidades = pedido.reprogramaciones + 1;

        return {
          ...pedido,
          incumplimientos,
          tasaIncumplimiento: redondear(
            (incumplimientos / oportunidades) * 100,
          ),
        };
      })
      .filter((pedido) => pedido.incumplimientos > 0)
      .sort(
        (a, b) =>
          b.tasaIncumplimiento - a.tasaIncumplimiento ||
          b.incumplimientos - a.incumplimientos ||
          a.idPedido - b.idPedido,
      )
      .slice(0, LIMITE_TOP_INCUMPLIMIENTO);
  }
}
