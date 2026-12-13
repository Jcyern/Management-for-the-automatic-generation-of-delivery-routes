import { useEffect, useState } from 'react';
import { pedidosService } from '../../pedidos/services/pedidosService';
import { reprogramacionesService } from '../../reprogramaciones/services/reprogramacionesService';
import { rutasService } from '../../rutas/services/rutasService';

/**
 * Metrics shown on the logistics coordinator's home panel.
 *
 * Every field is `null` while loading or when its request fails, so the view
 * can render a neutral placeholder without hiding the rest of the metrics.
 */
export interface LogisticoHomeStats {
  /** Orders still waiting to be assigned to a route. */
  pedidosPendientes: number | null;

  /** Routes managed by the coordinator. */
  rutasGeneradas: number | null;

  /** Managed routes currently in execution. */
  rutasEnCurso: number | null;

  /** Reschedule requests still waiting for a decision. */
  reprogramacionesPendientes: number | null;
}

const INITIAL_STATS: LogisticoHomeStats = {
  pedidosPendientes: null,
  rutasGeneradas: null,
  rutasEnCurso: null,
  reprogramacionesPendientes: null,
};

/**
 * Loads the logistics coordinator home metrics from the existing API
 * endpoints.
 *
 * Requests run in parallel and are settled independently: one failing request
 * only leaves its own metric as `null`.
 */
export function useLogisticoStats(): {
  stats: LogisticoHomeStats;
  isLoading: boolean;
} {
  const [stats, setStats] = useState<LogisticoHomeStats>(INITIAL_STATS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      pedidosService.getAll(),
      rutasService.getAll(),
      reprogramacionesService.getAll(),
    ]).then(([pedidos, rutas, reprogramaciones]) => {
      if (cancelled) return;

      setStats({
        pedidosPendientes:
          pedidos.status === 'fulfilled'
            ? pedidos.value.filter((pedido) => pedido.estado === 'pendiente')
                .length
            : null,
        rutasGeneradas:
          rutas.status === 'fulfilled' ? rutas.value.length : null,
        rutasEnCurso:
          rutas.status === 'fulfilled'
            ? rutas.value.filter((ruta) => ruta.estado === 'En_Curso').length
            : null,
        reprogramacionesPendientes:
          reprogramaciones.status === 'fulfilled'
            ? reprogramaciones.value.filter(
                (solicitud) => solicitud.resultado === null,
              ).length
            : null,
      });
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return { stats, isLoading };
}
