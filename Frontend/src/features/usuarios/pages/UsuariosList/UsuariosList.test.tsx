/**
 * Unit tests for the `UsuariosList` page.
 *
 * Covers list rendering, the creation modal, service invocation and the
 * success feedback shown after creating a user.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UsuariosList } from './UsuariosList';
import { ApiError } from '../../../../lib/apiClient';
import { usePermissions } from '../../../../hooks/usePermissions';
import { useUsuarios } from '../../hooks/useUsuarios';
import { usuariosService } from '../../services/usuariosService';
import type { CrearUsuarioInput, UsuarioAdmin } from '../../types/usuario';

vi.mock('../../hooks/useUsuarios', () => ({
  useUsuarios: vi.fn(),
}));

vi.mock('../../../../hooks/usePermissions', () => ({
  usePermissions: vi.fn(),
}));

vi.mock('../../services/usuariosService', () => ({
  usuariosService: {
    create: vi.fn(),
  },
}));

vi.mock('../../components/UsuarioForm', () => ({
  UsuarioForm: ({
    onSubmit,
  }: {
    onSubmit: (data: CrearUsuarioInput) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onSubmit({
          nombre: 'Nuevo Usuario',
          email: 'nuevo@rutas.local',
          password: 'Secreta123',
          rol: 'logistico',
          centrosCrearIds: [1],
          centrosValidarIds: [],
        })
      }
    >
      Enviar usuario de prueba
    </button>
  ),
}));

const usuarios: UsuarioAdmin[] = [
  {
    id: 1,
    correo: 'admin@rutas.local',
    nombre: 'Admin',
    rol: 'administrador',
    activo: true,
    coordinador: {
      especialidad: 'ADMINISTRADOR',
      centrosCrearRuta: [{ id: 1, nombre: 'Centro Norte' }],
      centrosValidarRuta: [{ id: 1, nombre: 'Centro Norte' }],
    },
    repartidor: null,
  },
  {
    id: 2,
    correo: 'rep@rutas.local',
    nombre: 'Carlos',
    rol: 'repartidor',
    activo: false,
    coordinador: null,
    repartidor: {
      edad: 30,
      flota: { id: 2, nombre: 'Flota Sur' },
      centros: [{ id: 2, nombre: 'Centro Sur' }],
    },
  },
];

const mockUseUsuarios = vi.mocked(useUsuarios);
const mockUsePermissions = vi.mocked(usePermissions);

function mockUsersResult(overrides: Partial<ReturnType<typeof useUsuarios>> = {}) {
  const refresh = vi.fn();
  mockUseUsuarios.mockReturnValue({
    usuarios,
    isLoading: false,
    error: null,
    refresh,
    ...overrides,
  });
  return { refresh };
}

describe('UsuariosList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsePermissions.mockReturnValue({
      canManageUsers: true,
    } as ReturnType<typeof usePermissions>);
    mockUsersResult();
    vi.mocked(usuariosService.create).mockResolvedValue({
      id: 3,
      correo: 'nuevo@rutas.local',
      nombre: 'Nuevo Usuario',
      rol: 'COORDINADOR',
      rolEfectivo: 'LOGISTICO',
    });
  });

  it('renders the loaded users with their role and profile summary', () => {
    render(<UsuariosList />);

    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByText('admin@rutas.local')).toBeInTheDocument();
    expect(screen.getByText('Administrador')).toBeInTheDocument();
    expect(screen.getByText('Repartidor')).toBeInTheDocument();
    expect(screen.getByText('Flota Sur · 1 centro')).toBeInTheDocument();
  });

  it('shows the real presence status of each user', () => {
    render(<UsuariosList />);

    expect(screen.getByText('En línea')).toBeInTheDocument();
    expect(screen.getByText('Desconectado')).toBeInTheDocument();
  });

  it('hides the creation action when the user cannot manage users', () => {
    mockUsePermissions.mockReturnValue({
      canManageUsers: false,
    } as ReturnType<typeof usePermissions>);

    render(<UsuariosList />);

    expect(
      screen.queryByRole('button', { name: /nuevo usuario/i }),
    ).not.toBeInTheDocument();
  });

  it('creates a user and refreshes the list', async () => {
    const user = userEvent.setup();
    const { refresh } = mockUsersResult();

    render(<UsuariosList />);

    await user.click(
      screen.getByRole('button', { name: /nuevo usuario/i }),
    );

    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', {
        name: /enviar usuario de prueba/i,
      }),
    );

    await waitFor(() => {
      expect(usuariosService.create).toHaveBeenCalledWith({
        nombre: 'Nuevo Usuario',
        email: 'nuevo@rutas.local',
        password: 'Secreta123',
        rol: 'logistico',
        centrosCrearIds: [1],
        centrosValidarIds: [],
      });
    });
    expect(refresh).toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.getByText(/fue creado correctamente/i),
    ).toBeInTheDocument();
  });

  it('shows an API error and keeps the modal open', async () => {
    const user = userEvent.setup();
    const { refresh } = mockUsersResult();
    vi.mocked(usuariosService.create).mockRejectedValue(
      new ApiError('El correo ya está registrado', 409),
    );

    render(<UsuariosList />);

    await user.click(
      screen.getByRole('button', { name: /nuevo usuario/i }),
    );

    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', {
        name: /enviar usuario de prueba/i,
      }),
    );

    expect(
      await within(dialog).findByText(/el correo ya está registrado/i),
    ).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
