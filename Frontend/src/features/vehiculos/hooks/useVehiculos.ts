import { useEffect, useState } from 'react';
import { ApiError } from '../../../lib/apiClient';
import { vehiculosService } from '../services/vehiculosService';
import type { Vehiculo } from '../types/vehiculo';

/**
 * Return shape of the `useVehiculos` hook.
 */
interface UseVehiculosResult {
  /** Vehicles loaded from the backend. */
  vehiculos: Vehiculo[];

  /** Whether the initial load or a refresh is in progress. */
  isLoading: boolean;

  /** Error message if the load failed. */
  error: string | null;

  /** Forces a reload of the vehicles. */
  refresh: () => void;
}

/**
 * Loads the list of vehicles from the API and exposes its state.
 *
 * @param enabled Whether the hook should load vehicles. Defaults to true.
 * @returns The current vehicles, the loading/error state and a refresh function.
 */
export function useVehiculos(enabled = true): UseVehiculosResult {
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const data = await vehiculosService.getAll();

        if (!cancelled) {
          setVehiculos(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Error al cargar los vehículos',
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
  }, [enabled, reloadKey]);

  return {
    vehiculos: enabled ? vehiculos : [],
    isLoading: enabled ? isLoading : false,
    error: enabled ? error : null,
    refresh: () => setReloadKey((key) => key + 1),
  };
}
