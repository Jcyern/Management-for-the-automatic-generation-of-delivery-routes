import { useEffect, useState } from 'react';
import { ApiError } from '../../../lib/apiClient';
import { usuariosService } from '../services/usuariosService';
import type { UsuarioAdmin } from '../types/usuario';

interface UseUsuariosResult {
  /** Users loaded from the backend. */
  usuarios: UsuarioAdmin[];

  /** Whether the initial load or a refresh is in progress. */
  isLoading: boolean;

  /** Error message if the load failed. */
  error: string | null;

  /** Forces a reload of the users. */
  refresh: () => void;
}

/**
 * Loads the administrative user list and exposes its state.
 *
 * @returns The current users, loading/error state and a refresh callback.
 */
export function useUsuarios(): UseUsuariosResult {
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const data = await usuariosService.getAll();

        if (!cancelled) {
          setUsuarios(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Error al cargar los usuarios',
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
    usuarios,
    isLoading,
    error,
    refresh: () => setReloadKey((key) => key + 1),
  };
}
