/**
 * Unit tests for the `PedidosList` page.
 *
 * Covers list rendering, empty states, role-based actions, and the API
 * errors shown inside the form modal.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PedidosList } from './PedidosList';
import { ApiError } from '../../../../lib/apiClient';
import { DuplicatePedidoError } from '../../services/pedidosService';
import { useAuth } from '../../../auth/context/AuthContext';
import { usePedidos } from '../../hooks/usePedidos';
import { pedidosService } from '../../services/pedidosService';
import type { Pedido, PedidoCreateInput } from '../../types/pedido';

vi.mock('../../../auth/context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../hooks/usePedidos', () => ({
  usePedidos: vi.fn(),
}));

vi.mock('../../services/pedidosService', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../services/pedidosService')>();
  return {
    ...actual,
    pedidosService: {
      ...actual.pedidosService,
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
});

vi.mock('../../components/PedidoFiltersBar', () => ({
  PedidoFiltersBar: () => <div data-testid="filters-bar" />,
}));

vi.mock('../../components/PedidoForm', () => ({
  PedidoForm: ({
    onSubmit,
    submitLabel,
  }: {
    onSubmit: (data: PedidoCreateInput) => void;
    submitLabel?: string;
  }) => (
    <button
      type="button"
      onClick={() =>
        onSubmit({
          destinatario: 'Ana Pérez',
          direccion: 'Calle 23 #10',
          centroId: 1,
          zonaId: 10,
          tipoEntrega: 'paqueteria',
          prioridad: 'media',
        })
      }
    >
      {submitLabel ?? 'Crear pedido'}
    </button>
  ),
}));

const mockUseAuth = vi.mocked(useAuth);
const mockUsePedidos = vi.mocked(usePedidos);

function buildPedido(overrides: Partial<Pedido> = {}): Pedido {
  return {
    id: '1',
    centroId: 1,
    centroNombre: 'Centro Habana',
    zonaId: 3,
    tipoEntrega: 'paqueteria',
    prioridad: 'media',
    estado: 'pendiente',
    idRuta: null,
    direccion: 'Calle 23 #10',
    destinatario: 'Ana Pérez',
    idCoordinador: 2,
    creadoPor: 'Coordinador',
    fechaPrevista: '2026-01-01T00:00:00.000Z',
    fechaEntrega: null,
    latitud: null,
    longitud: null,
    ...overrides,
  };
}

function mockPedidosResult(pedidos: Pedido[]) {
  const refresh = vi.fn();
  mockUsePedidos.mockReturnValue({
    pedidos,
    total: pedidos.length,
    isLoading: false,
    error: null,
    filters: {},
    setFilters: vi.fn(),
    sortKey: 'fechaPrevista',
    sortDirection: 'desc',
    toggleSort: vi.fn(),
    page: 1,
    totalPages: 1,
    setPage: vi.fn(),
    refresh,
  });
  return { refresh };
}

function mockUser(role: 'admin' | 'logistico', id = '2') {
  mockUseAuth.mockReturnValue({
    user: {
      id,
      name: 'Usuario',
      email: 'usuario@example.com',
      role,
    },
    token: 'token',
    isAuthenticated: true,
    isLoading: false,
    login: vi.fn(),
    logout: vi.fn(),
  });
}

describe('PedidosList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser('logistico');
    mockPedidosResult([buildPedido()]);
  });

  it('renders the loaded orders', () => {
    render(<PedidosList />);

    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('Calle 23 #10')).toBeInTheDocument();
  });

  it('renders the empty state when there are no orders', () => {
    mockPedidosResult([]);

    render(<PedidosList />);

    expect(
      screen.getByText(
        'No hay pedidos que coincidan con los filtros aplicados.',
      ),
    ).toBeInTheDocument();
  });

  it('shows edit and delete actions to administrators', () => {
    mockUser('admin');

    render(<PedidosList />);

    expect(
      screen.getByRole('button', { name: 'Editar pedido 1' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Eliminar pedido 1' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Nuevo pedido' }),
    ).not.toBeInTheDocument();
  });

  it('deletes the order after confirming in the modal', async () => {
    const user = userEvent.setup();
    const { refresh } = mockPedidosResult([buildPedido()]);
    vi.mocked(pedidosService.delete).mockResolvedValue(undefined);

    render(<PedidosList />);

    await user.click(
      screen.getByRole('button', { name: 'Eliminar pedido 1' }),
    );

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Eliminar pedido' }),
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('button', { name: 'Eliminar' }),
    );

    await waitFor(() => {
      expect(pedidosService.delete).toHaveBeenCalledWith('1');
    });
    expect(refresh).toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not delete the order when the confirmation is cancelled', async () => {
    const user = userEvent.setup();

    render(<PedidosList />);

    await user.click(
      screen.getByRole('button', { name: 'Eliminar pedido 1' }),
    );

    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Cancelar' }),
    );

    expect(pedidosService.delete).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('only shows actions for orders created by the coordinator', () => {
    mockPedidosResult([
      buildPedido(),
      buildPedido({ id: '2', idCoordinador: 7, destinatario: 'Luis Gómez' }),
    ]);

    render(<PedidosList />);

    expect(
      screen.getByRole('button', { name: 'Editar pedido 1' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Editar pedido 2' }),
    ).not.toBeInTheDocument();
  });

  it('shows a duplicate alert inside the form modal and keeps it open', async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    vi.mocked(pedidosService.create).mockRejectedValue(
      new DuplicatePedidoError(
        'Ya existe un pedido con estos datos. Por favor, modifique la información.',
      ),
    );

    render(<PedidosList />);

    await user.click(screen.getByRole('button', { name: 'Nuevo pedido' }));
    await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

    const dialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect(within(dialog).getByRole('alert')).toBeInTheDocument();
    });

    expect(within(dialog).getByText('Pedido duplicado')).toBeInTheDocument();
    expect(
      within(dialog).getByText(/Ya existe un pedido con estos datos/),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('shows a generic alert when the order cannot be created', async () => {
    const user = userEvent.setup();
    vi.mocked(pedidosService.create).mockRejectedValue(
      new ApiError('No se pudo conectar con el servidor', 0),
    );

    render(<PedidosList />);

    await user.click(screen.getByRole('button', { name: 'Nuevo pedido' }));
    await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

    const dialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect(
        within(dialog).getByText('No se pudo crear el pedido'),
      ).toBeInTheDocument();
    });

    expect(
      within(dialog).getByText('No se pudo conectar con el servidor'),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
