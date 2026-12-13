import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AUTH_EXPIRED_EVENT } from '../../../lib/authEvents';
import { decodeJwtPayload, tokenExpirado } from '../../../lib/token';
import { authService } from '../services/authService';
import type { User } from '../types/auth';
import { AuthContext } from './AuthContext';

interface StoredSession {
  user: User | null;
  token: string | null;
}

/**
 * Removes the session from local storage.
 */
function clearStoredSession(): void {
  localStorage.removeItem('user');
  localStorage.removeItem('token');
}

function readStoredSession(): StoredSession {
  const storedUser = localStorage.getItem('user');
  const storedToken = localStorage.getItem('token');

  if (!storedUser || !storedToken || tokenExpirado(storedToken)) {
    clearStoredSession();
    return { user: null, token: null };
  }

  try {
    const parsed = JSON.parse(storedUser) as User;
    return {
      user: {
        ...parsed,
        centrosCrearIds: parsed.centrosCrearIds ?? [],
        centrosValidarIds: parsed.centrosValidarIds ?? [],
        centroIds: parsed.centroIds ?? [],
      },
      token: storedToken,
    };
  } catch {
    clearStoredSession();
    return { user: null, token: null };
  }
}

/** Maximum delay accepted by `setTimeout` without overflowing. */
const MAX_TIMEOUT_MS = 2_147_483_647;

/**
 * Authentication context provider.
 *
 * Wraps the whole application and exposes the current user, the JWT token,
 * the session state, and the login/logout functions to any child component
 * through the `useAuth` hook.
 *
 * Restores the session synchronously from `localStorage` before the first
 * render so authenticated routes do not flash a loading state. Sessions with
 * an expired token are discarded, and an active session is closed
 * automatically when its token expires or when the API answers with 401.
 *
 * @param props.children - Child components that will have access to the context.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(readStoredSession);

  /** Clears the local session without contacting the backend. */
  const expireSession = useCallback(() => {
    setSession({ user: null, token: null });
    clearStoredSession();
  }, []);

  /**
   * Authenticates the user and stores the session in state and localStorage.
   *
   * @param email - User's email address.
   * @param password - User's plain-text password.
   * @throws Error if the credentials are invalid.
   */
  const login = async (email: string, password: string) => {
    const { user: loggedUser, token: accessToken } = await authService.login(
      email,
      password,
    );

    setSession({ user: loggedUser, token: accessToken });
    localStorage.setItem('user', JSON.stringify(loggedUser));
    localStorage.setItem('token', accessToken);
  };

  /**
   * Logs out the current user.
   *
   * Notifies the backend (best effort) so the presence mark is removed, then
   * clears the local session.
   */
  const logout = useCallback(() => {
    void authService.logout().catch(() => undefined);
    expireSession();
  }, [expireSession]);

  // Closes the session exactly when the access token expires.
  useEffect(() => {
    if (!session.token) return;

    const exp = decodeJwtPayload(session.token)?.exp;
    const restante = exp ? exp * 1000 - Date.now() : 0;

    // A missing or past expiration is resolved on the next tick so the effect
    // does not trigger a synchronous cascading render.
    const temporizador = setTimeout(
      expireSession,
      restante > 0 ? Math.min(restante, MAX_TIMEOUT_MS) : 0,
    );
    return () => clearTimeout(temporizador);
  }, [session.token, expireSession]);

  // Clears the session when any authenticated request answers with 401.
  useEffect(() => {
    const handleExpired = () => expireSession();

    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, [expireSession]);

  return (
    <AuthContext.Provider
      value={{
        user: session.user,
        token: session.token,
        isAuthenticated: !!session.user && !!session.token,
        isLoading: false,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
