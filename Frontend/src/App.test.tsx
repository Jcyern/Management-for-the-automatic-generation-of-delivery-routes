/**
 * Routing tests for the public entry point.
 *
 * The root shows the landing page to anonymous visitors and sends an
 * authenticated session straight to the dashboard.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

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
    localStorage.setItem('token', 'jwt-token');

    render(<App />);

    expect(
      screen.getByRole('heading', { name: /hola, ana/i }),
    ).toBeInTheDocument();
  });
});
