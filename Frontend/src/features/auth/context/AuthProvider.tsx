import { useState, type ReactNode } from 'react';
import { authService } from '../services/authService';
import type { User } from '../types/auth';
import { AuthContext } from './AuthContext';

interface StoredSession {
  user: User | null;
  token: string | null;
}

function readStoredSession(): StoredSession {
  const storedUser = localStorage.getItem('user');
  const storedToken = localStorage.getItem('token');

  if (!storedUser || !storedToken) {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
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
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    return { user: null, token: null };
  }
}

/**
 * Authentication context provider.
 *
 * Wraps the whole application and exposes the current user, the JWT token,
 * the session state, and the login/logout functions to any child component
 * through the `useAuth` hook.
 *
 * Restores the session synchronously from `localStorage` before the first
 * render so authenticated routes do not flash a loading state.
 *
 * @param props.children - Child components that will have access to the context.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(readStoredSession);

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

  /** Logs out the current user and clears the local storage. */
  const logout = () => {
    setSession({ user: null, token: null });
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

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
