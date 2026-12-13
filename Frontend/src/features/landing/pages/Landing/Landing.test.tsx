/**
 * Unit tests for the public landing page.
 *
 * Covers the hero content, the access card and the single call to action:
 * every sign-in entry point points to the animated login at /login.
 */

import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Landing } from './Landing';

describe('Landing', () => {
  const renderLanding = () =>
    render(
      <MemoryRouter initialEntries={['/']}>
        <Landing />
      </MemoryRouter>,
    );

  it('renders the headline and the access card', () => {
    renderLanding();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /planifica, valida y ejecuta/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/accede a tu panel/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/administrador · supervisor · logístico · repartidor/i),
    ).toBeInTheDocument();
  });

  it('has no login form on the landing itself', () => {
    renderLanding();

    expect(screen.queryByLabelText(/correo electrónico/i)).toBeNull();
    expect(screen.queryByLabelText(/^contraseña$/i)).toBeNull();
  });

  it('sends the access card button to the animated login', () => {
    renderLanding();

    const card = screen
      .getByText(/accede a tu panel/i)
      .closest('.access-card') as HTMLElement;

    expect(
      within(card).getByRole('link', { name: /^iniciar sesión$/i }),
    ).toHaveAttribute('href', '/login');
  });

  it('sends every sign-in entry point to the animated login', () => {
    renderLanding();

    const links = screen.getAllByRole('link', { name: /^iniciar sesión$/i });
    expect(links.length).toBeGreaterThanOrEqual(3);

    for (const link of links) {
      expect(link).toHaveAttribute('href', '/login');
    }
  });
});
