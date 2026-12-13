import { useEffect, useState } from 'react';
import { centrosService } from '../../centros/services/centrosService';
import { reprogramacionesService } from '../../reprogramaciones/services/reprogramacionesService';
import { usuariosService } from '../../usuarios/services/usuariosService';

/**
 * Metrics shown on the administrator's home panel.
 *
 * Every field is `null` while loading or when its request fails, so the view
 * can render a neutral placeholder without hiding the rest of the metrics.
 */
export interface AdminHomeStats {
  /** Total registered users. */
  usuarios: number | null;

  /** Total distribution centers. */
  centros: number | null;

  /** Number of distinct zones covered by the centers. */
  zonas: number | null;

  /** Reschedule requests still waiting for a decision. */
  reprogramacionesPendientes: number | null;
}

const INITIAL_STATS: AdminHomeStats = {
  usuarios: null,
  centros: null,
  zonas: null,
  reprogramacionesPendientes: null,
};

/**
 * Loads the administrator home metrics from the existing API endpoints.
 *
 * Requests run in parallel and are settled independently: one failing request
 * only leaves its own metric as `null`.
 */
export function useAdminStats(): {
  stats: AdminHomeStats;
  isLoading: boolean;
} {
  const [stats, setStats] = useState<AdminHomeStats>(INITIAL_STATS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      usuariosService.getAll(),
      centrosService.getAll(),
      reprogramacionesService.getAll(),
    ]).then(([usuarios, centros, reprogramaciones]) => {
      if (cancelled) return;

      setStats({
        usuarios:
          usuarios.status === 'fulfilled' ? usuarios.value.length : null,
        centros:
          centros.status === 'fulfilled' ? centros.value.length : null,
        zonas:
          centros.status === 'fulfilled'
            ? new Set(
                centros.value.flatMap((centro) =>
                  centro.zonas.map((zona) => zona.id),
                ),
              ).size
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
