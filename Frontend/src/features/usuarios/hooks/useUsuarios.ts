import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../../../lib/apiClient';
import { usuariosService } from '../services/usuariosService';
import type { UsuarioAdmin } from '../types/usuario';

/** How often the presence status is refreshed in the background. */
const INTERVALO_ACTUALIZACION_MS = 30_000;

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
 * A silent refresh runs every 30 seconds so the online/offline status stays
 * current without making the table flash its loading state.
 *
 * @returns The current users, loading/error state and a refresh callback.
 */
export function useUsuarios(): UseUsuariosResult {
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const silenciosoRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const silencioso = silenciosoRef.current;
    silenciosoRef.current = false;

    async function load() {
      if (!silencioso) {
        setIsLoading(true);
        setError(null);
      }

      try {
        const data = await usuariosService.getAll();

        if (!cancelled) {
          setUsuarios(data);
        }
      } catch (err) {
        if (!cancelled && !silencioso) {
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

  useEffect(() => {
    const temporizador = setInterval(() => {
      silenciosoRef.current = true;
      setReloadKey((key) => key + 1);
    }, INTERVALO_ACTUALIZACION_MS);

    return () => clearInterval(temporizador);
  }, []);

  return {
    usuarios,
    isLoading,
    error,
    refresh: () => setReloadKey((key) => key + 1),
  };
}
