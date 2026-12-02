import { useEffect, useState } from 'react';
import { ApiError } from '../../../lib/apiClient';
import { pedidosService } from '../services/pedidosService';
import type { CentroPedidoOption } from '../types/pedido';

/**
 * Return shape of the `useCentrosPedido` hook.
 */
interface UseCentrosPedidoResult {
  /** Centers where the current user can create orders. */
  centros: CentroPedidoOption[];

  /** Whether the initial load or a refresh is in progress. */
  isLoading: boolean;

  /** Error message if the load failed. */
  error: string | null;

  /** Forces a reload of the centers. */
  refresh: () => void;
}

/**
 * Loads centers and their zones for order forms or filters.
 *
 * The `create` scope returns only centers where the user can create orders.
 * The `visible` scope returns every center the user can read, which lets
 * supervisors filter orders without gaining creation permissions.
 *
 * @param scope Whether to load creation centers or all visible centers.
 * @returns The authorized centers, loading/error state and a refresh function.
 */
export function useCentrosPedido(
  scope: 'create' | 'visible' = 'create',
): UseCentrosPedidoResult {
  const [centros, setCentros] = useState<CentroPedidoOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const data =
          scope === 'visible'
            ? await pedidosService.getCentrosVisibles()
            : await pedidosService.getCentros();

        if (!cancelled) {
          setCentros(data);
        }
      } catch (err) {
        console.error(
          '[useCentrosPedido] Error al cargar los centros disponibles',
          err,
        );
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Error al cargar los centros disponibles',
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [reloadKey, scope]);

  return {
    centros,
    isLoading,
    error,
    refresh: () => setReloadKey((key) => key + 1),
  };
}
