/**
 * Routing tests for the public entry point.
 *
 * The root shows the landing page to anonymous visitors and sends an
 * authenticated session straight to the dashboard.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

/** Builds a JWT-shaped token with a payload readable by the auth provider. */
function crearToken(segundosRestantes: number): string {
  const exp = Math.floor(Date.now() / 1000) + segundosRestantes;
  const payload = btoa(JSON.stringify({ exp }));
  return `header.${payload}.signature`;
}

describe('App routing', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('shows the landing page for anonymous visitors at the root', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /planifica, valida y ejecuta/i,
      }),
    ).toBeInTheDocument();
  });

  it('sends an authenticated user from the root to the dashboard', () => {
    localStorage.setItem(
      'user',
      JSON.stringify({
        id: '1',
        name: 'Ana',
        email: 'ana@test.com',
        role: 'admin',
      }),
    );
    localStorage.setItem('token', crearToken(3600));

    render(<App />);

    expect(
      screen.getByRole('heading', { name: /hola, ana/i }),
    ).toBeInTheDocument();
  });

  it('shows the landing page when the stored token is expired', () => {
    localStorage.setItem(
      'user',
      JSON.stringify({
        id: '1',
        name: 'Ana',
        email: 'ana@test.com',
        role: 'admin',
      }),
    );
    localStorage.setItem('token', crearToken(-60));

    render(<App />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /planifica, valida y ejecuta/i,
      }),
    ).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBeNull();
  });
});
