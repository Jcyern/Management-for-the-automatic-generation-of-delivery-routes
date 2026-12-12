import { useEffect, useState } from 'react';
import { centrosService } from '../../centros/services/centrosService';
import { rutasService } from '../../rutas/services/rutasService';

/**
 * Metrics shown on the supervisor's home panel.
 *
 * Every field is `null` while loading or when its request fails, so the view
 * can render a neutral placeholder without hiding the rest of the metrics.
 */
export interface SupervisorHomeStats {
  /** Routes waiting for the supervisor's validation. */
  rutasPorValidar: number | null;

  /** Routes currently in execution. */
  rutasActivas: number | null;

  /** Distribution centers visible to the supervisor. */
  centrosSupervisados: number | null;
}

const INITIAL_STATS: SupervisorHomeStats = {
  rutasPorValidar: null,
  rutasActivas: null,
  centrosSupervisados: null,
};

/**
 * Loads the supervisor home metrics from the existing API endpoints.
 *
 * Requests run in parallel and are settled independently: one failing request
 * only leaves its own metric as `null`.
 */
export function useSupervisorStats(): {
  stats: SupervisorHomeStats;
  isLoading: boolean;
} {
  const [stats, setStats] = useState<SupervisorHomeStats>(INITIAL_STATS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      rutasService.getAll(),
      centrosService.getAll(),
    ]).then(([rutas, centros]) => {
      if (cancelled) return;

      setStats({
        rutasPorValidar:
          rutas.status === 'fulfilled'
            ? rutas.value.filter((ruta) => ruta.validada === null).length
            : null,
        rutasActivas:
          rutas.status === 'fulfilled'
            ? rutas.value.filter((ruta) => ruta.estado === 'En_Curso').length
            : null,
        centrosSupervisados:
          centros.status === 'fulfilled' ? centros.value.length : null,
      });
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return { stats, isLoading };
}
