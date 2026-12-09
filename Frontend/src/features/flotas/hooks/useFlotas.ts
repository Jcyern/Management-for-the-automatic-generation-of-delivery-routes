import { useEffect, useState } from 'react';
import { ApiError } from '../../../lib/apiClient';
import { flotasService } from '../services/flotasService';
import type { Flota } from '../types/flota';

/**
 * Return shape of the `useFlotas` hook.
 */
interface UseFlotasResult {
  /** Fleets loaded from the backend. */
  flotas: Flota[];

  /** Whether the initial load or a refresh is in progress. */
  isLoading: boolean;

  /** Error message if the load failed. */
  error: string | null;

  /** Forces a reload of the fleets. */
  refresh: () => void;
}

/**
 * Loads the list of fleets from the API and exposes its state.
 *
 * @returns The current fleets, the loading/error state and a refresh function.
 */
export function useFlotas(): UseFlotasResult {
  const [flotas, setFlotas] = useState<Flota[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const data = await flotasService.getAll();

        if (!cancelled) {
          setFlotas(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Error al cargar las flotas',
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
  }, [reloadKey]);

  return {
    flotas,
    isLoading,
    error,
    refresh: () => setReloadKey((key) => key + 1),
  };
}
