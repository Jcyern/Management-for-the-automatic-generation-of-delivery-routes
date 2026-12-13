/**
 * Unit tests for the `useAuth` hook and the `AuthProvider` context.
 *
 * Covers session restoration from localStorage, the login flow, logout and
 * the automatic closing of sessions with an expired or rejected token. The
 * authService is mocked to isolate the context logic from the actual
 * authentication implementation.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AUTH_EXPIRED_EVENT } from '../../../lib/authEvents';
import { useAuth } from './AuthContext';
import { AuthProvider } from './AuthProvider';
import { authService } from '../services/authService';
import type { LoginResult, User } from '../types/auth';

vi.mock('../services/authService', () => ({
  authService: {
    login: vi.fn(),
    logout: vi.fn(),
  },
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

/** Builds a JWT-shaped token with a payload readable by the provider. */
function crearToken(segundosRestantes: number): string {
  const exp = Math.floor(Date.now() / 1000) + segundosRestantes;
  const payload = btoa(JSON.stringify({ exp }));
  return `header.${payload}.signature`;
}

const mockUser: User = {
  id: '1',
  name: 'Test User',
  email: 'test@test.com',
  role: 'logistico',
  centrosCrearIds: [],
  centrosValidarIds: [],
  centroIds: [],
};

const tokenVigente = crearToken(3600);

const mockLoginResult: LoginResult = {
  user: mockUser,
  token: tokenVigente,
};

describe('useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(authService.logout).mockResolvedValue(undefined);
  });

  it('should start with no user and finish loading after mount', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
  });

  it('should login and store the user and token', async () => {
    vi.mocked(authService.login).mockResolvedValue(mockLoginResult);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.login('test@test.com', 'password123');
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.token).toBe(tokenVigente);
    expect(result.current.isAuthenticated).toBe(true);
    expect(localStorage.getItem('user')).toBe(JSON.stringify(mockUser));
    expect(localStorage.getItem('token')).toBe(tokenVigente);
  });

  it('should restore the session from localStorage', async () => {
    localStorage.setItem('user', JSON.stringify(mockUser));
    localStorage.setItem('token', tokenVigente);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.token).toBe(tokenVigente);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('should discard a stored session with an expired token', async () => {
    localStorage.setItem('user', JSON.stringify(mockUser));
    localStorage.setItem('token', crearToken(-60));

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem('user')).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('should discard a stored session without a token', async () => {
    localStorage.setItem('user', JSON.stringify(mockUser));

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('should logout, notify the backend and clear the user and token', async () => {
    localStorage.setItem('user', JSON.stringify(mockUser));
    localStorage.setItem('token', tokenVigente);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toEqual(mockUser);

    act(() => {
      result.current.logout();
    });

    expect(authService.logout).toHaveBeenCalledTimes(1);
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('should clear the session when the API reports an expired token', async () => {
    localStorage.setItem('user', JSON.stringify(mockUser));
    localStorage.setItem('token', tokenVigente);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    });

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
  });
});
