import { useEffect, useState } from 'react';
import { reprogramacionesService } from '../../reprogramaciones/services/reprogramacionesService';
import { rutasService } from '../../rutas/services/rutasService';

/**
 * Metrics shown on the delivery driver's home panel.
 *
 * Every field is `null` while loading or when its request fails, so the view
 * can render a neutral placeholder without hiding the rest of the metrics.
 */
export interface RepartidorHomeStats {
  /** Routes currently assigned to the driver. */
  rutasAsignadas: number | null;

  /** Assigned routes currently in execution. */
  rutasEnCurso: number | null;

  /** Orders in the driver's routes that are not delivered or failed yet. */
  entregasPendientes: number | null;

  /** Orders contained in the driver's routes. */
  entregasProgramadas: number | null;

  /** Reschedule requests from the driver still waiting for a decision. */
  reprogramacionesPendientes: number | null;
}

const INITIAL_STATS: RepartidorHomeStats = {
  rutasAsignadas: null,
  rutasEnCurso: null,
  entregasPendientes: null,
  entregasProgramadas: null,
  reprogramacionesPendientes: null,
};

/**
 * Loads the delivery driver home metrics from the existing API endpoints.
 *
 * Requests run in parallel and are settled independently: one failing request
 * only leaves its own metrics as `null`.
 */
export function useRepartidorStats(): {
  stats: RepartidorHomeStats;
  isLoading: boolean;
} {
  const [stats, setStats] = useState<RepartidorHomeStats>(INITIAL_STATS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      rutasService.getMisRutas(),
      reprogramacionesService.getAll(),
    ]).then(([rutas, reprogramaciones]) => {
      if (cancelled) return;

      const pedidos =
        rutas.status === 'fulfilled'
          ? rutas.value.flatMap((ruta) =>
              (ruta.paradas ?? []).flatMap((parada) => parada.pedidoAsociados),
            )
          : null;

      setStats({
        rutasAsignadas:
          rutas.status === 'fulfilled' ? rutas.value.length : null,
        rutasEnCurso:
          rutas.status === 'fulfilled'
            ? rutas.value.filter((ruta) => ruta.estado === 'En_Curso').length
            : null,
        entregasPendientes:
          pedidos === null
            ? null
            : pedidos.filter(
                (pedido) =>
                  pedido.estado !== 'Entregado' &&
                  pedido.estado !== 'Fallido',
              ).length,
        entregasProgramadas: pedidos === null ? null : pedidos.length,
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
