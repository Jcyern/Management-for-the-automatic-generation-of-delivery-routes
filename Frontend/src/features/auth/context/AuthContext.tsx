import { createContext, useContext } from 'react';
import type { AuthContextType } from '../types/auth';

/**
 * React context that stores the authentication session.
 *
 * Do not use directly. Use the `useAuth` hook instead.
 */
export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

/**
 * Hook that exposes the authentication context.
 *
 * Must be called inside a component wrapped by `<AuthProvider>`.
 *
 * @throws Error if used outside the `AuthProvider`.
 * @returns The context with the user, the session state, and the auth functions.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
