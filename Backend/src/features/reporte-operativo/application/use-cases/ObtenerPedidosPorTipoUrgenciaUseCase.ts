import type {
  ContextoReporte,
  PedidosPorTipoUrgenciaReporte,
  ReporteFiltroInput,
} from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import {
  distribucionFija,
  porcentaje,
  PRIORIDAD_ETIQUETAS,
  PRIORIDAD_ORDEN,
  TIPO_ETIQUETAS,
  TIPO_ORDEN,
} from '../services/distribuciones.js';
import { resolverFiltroReporte } from '../services/resolverFiltroReporte.js';

const SIN_DATOS: PedidosPorTipoUrgenciaReporte = {
  totalPedidos: 0,
  porTipo: [],
  porPrioridad: [],
  tasaIncumplimiento: 0,
};

/**
 * Builds the RF-30 distribution of unique orders by delivery type and
 * urgency, counting each order once by its scheduled date.
 */
export class ObtenerPedidosPorTipoUrgenciaUseCase {
  constructor(private readonly repo: ReporteRepositoryPort) {}

  /**
   * Returns the type and urgency distributions plus the non-compliance rate.
   *
   * The rate counts orders failed or reprogrammed at least once over the
   * total number of unique orders in the period.
   *
   * @param filtro Requested report filters.
   * @param contexto Identity and scope of the requester.
   * @returns The distributions and the aggregate non-compliance rate.
   */
  async execute(
    filtro: ReporteFiltroInput,
    contexto: ContextoReporte,
  ): Promise<PedidosPorTipoUrgenciaReporte> {
    const filtroResuelto = await resolverFiltroReporte(
      this.repo,
      filtro,
      contexto,
    );
    if (!filtroResuelto) return SIN_DATOS;

    const pedidos =
      await this.repo.listarPedidosParaDistribucion(filtroResuelto);
    const incumplidos = pedidos.filter(
      (pedido) =>
        pedido.estado === 'fallido' || pedido.tieneReprogramacion,
    ).length;

    return {
      totalPedidos: pedidos.length,
      porTipo: distribucionFija(
        pedidos,
        TIPO_ORDEN,
        TIPO_ETIQUETAS,
        (pedido) => pedido.tipoEntrega,
      ),
      porPrioridad: distribucionFija(
        pedidos,
        PRIORIDAD_ORDEN,
        PRIORIDAD_ETIQUETAS,
        (pedido) => pedido.prioridad,
      ),
      tasaIncumplimiento: porcentaje(incumplidos, pedidos.length),
    };
  }
}
