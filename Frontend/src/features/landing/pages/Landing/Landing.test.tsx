/**
 * Unit tests for the public landing page.
 *
 * Covers the hero content, the access panel validation, a successful and a
 * failed sign-in, the password reveal and the link to the animated login.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Landing } from './Landing';
import { AuthProvider } from '../../../auth/context/AuthProvider';
import { authService } from '../../../auth/services/authService';
import type { User } from '../../../auth/types/auth';

const mockedNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockedNavigate,
  };
});

vi.mock('../../../auth/services/authService', () => ({
  authService: {
    login: vi.fn(),
  },
}));

const mockUser: User = {
  id: '1',
  name: 'Test',
  email: 'test@test.com',
  role: 'logistico',
};

describe('Landing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const renderLanding = () =>
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <Landing />
        </AuthProvider>
      </MemoryRouter>,
    );

  it('renders the headline and the access form', () => {
    renderLanding();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /planifica, valida y ejecuta/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/correo electrónico/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^contraseña$/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^iniciar sesión$/i }),
    ).toBeInTheDocument();
  });

  it('shows a validation hint when the form is incomplete', async () => {
    renderLanding();

    await userEvent.type(
      screen.getByLabelText(/correo electrónico/i),
      'correo-invalido',
    );
    await userEvent.click(
      screen.getByRole('button', { name: /^iniciar sesión$/i }),
    );

    expect(
      await screen.findByText(/el correo no tiene un formato válido/i),
    ).toBeInTheDocument();
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('signs in and navigates to the dashboard', async () => {
    vi.mocked(authService.login).mockResolvedValue({
      user: mockUser,
      token: 'jwt-token',
    });

    renderLanding();

    await userEvent.type(
      screen.getByLabelText(/correo electrónico/i),
      'test@test.com',
    );
    await userEvent.type(
      screen.getByLabelText(/^contraseña$/i),
      'password123',
    );
    await userEvent.click(
      screen.getByRole('button', { name: /^iniciar sesión$/i }),
    );

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith(
        'test@test.com',
        'password123',
      );
      expect(mockedNavigate).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('shows the backend error when the credentials are rejected', async () => {
    vi.mocked(authService.login).mockRejectedValue(
      new Error('Credenciales incorrectas'),
    );

    renderLanding();

    await userEvent.type(
      screen.getByLabelText(/correo electrónico/i),
      'test@test.com',
    );
    await userEvent.type(
      screen.getByLabelText(/^contraseña$/i),
      'password123',
    );
    await userEvent.click(
      screen.getByRole('button', { name: /^iniciar sesión$/i }),
    );

    expect(
      await screen.findByText(/credenciales incorrectas/i),
    ).toBeInTheDocument();
  });

  it('reveals the password with the visibility control', async () => {
    renderLanding();

    const password = screen.getByLabelText(/^contraseña$/i);
    expect(password).toHaveAttribute('type', 'password');

    await userEvent.click(
      screen.getByRole('button', { name: /mostrar contraseña/i }),
    );

    expect(password).toHaveAttribute('type', 'text');
  });

  it('links to the full-screen access page', () => {
    renderLanding();

    expect(
      screen.getByRole('link', { name: /pantalla de acceso completa/i }),
    ).toHaveAttribute('href', '/login');
  });
});
