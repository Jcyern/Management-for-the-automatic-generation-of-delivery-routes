import type { PrioridadPedido } from '../../../pedido/domain/Pedido.js';
import type { RutaRendimientoDatos } from '../dto/ReporteDtos.js';

/** Driver performance accumulated from the routes in the report scope. */
export interface RendimientoCalculado {
  idRepartidor: number;
  repartidor: string;
  idFlota: number;
  flota: string;
  rutasAsignadas: number;
  paradasAsignadas: number;
  paradasEnTiempo: number;
  tasaATiempo: number;
}

interface AcumuladoRepartidor {
  idRepartidor: number;
  repartidor: string;
  idFlota: number;
  flota: string;
  rutasAsignadas: number;
  paradasAsignadas: number;
  paradasEnTiempo: number;
}

/**
 * Calculates on-time performance for every driver found in the route data.
 *
 * A stop is on time only when all of its orders in the report scope were
 * delivered before or at the expected date. When a priority filter is
 * provided, only stops containing orders of that priority are counted.
 *
 * @param rutas Routes with their assigned driver and stops.
 * @param prioridad Optional order-priority filter.
 * @returns Driver totals and on-time rates, sorted by rate descending.
 */
export function calcularRendimientoRepartidores(
  rutas: RutaRendimientoDatos[],
  prioridad?: PrioridadPedido,
): RendimientoCalculado[] {
  const acumulados = new Map<number, AcumuladoRepartidor>();

  for (const ruta of rutas) {
    const acumulado = acumulados.get(ruta.idRepartidor) ?? {
      idRepartidor: ruta.idRepartidor,
      repartidor: ruta.repartidor,
      idFlota: ruta.idFlota,
      flota: ruta.flota,
      rutasAsignadas: 0,
      paradasAsignadas: 0,
      paradasEnTiempo: 0,
    };

    acumulado.rutasAsignadas += 1;

    for (const parada of ruta.paradas) {
      const pedidos = prioridad
        ? parada.pedidos.filter(
            (pedido) => pedido.prioridad === prioridad,
          )
        : parada.pedidos;

      if (prioridad && pedidos.length === 0) continue;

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
