/**
 * Unit tests for the reprogramming page.
 *
 * Covers the driver request history and the coordinator resolution actions.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReprogramacionesPage } from './ReprogramacionesPage';
import { useAuth } from '../../../auth/context/AuthContext';
import { reprogramacionesService } from '../../services/reprogramacionesService';
import type { Reprogramacion } from '../../types/reprogramacion';

vi.mock('../../../auth/context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../services/reprogramacionesService', () => ({
  reprogramacionesService: {
    getAll: vi.fn(),
    resolve: vi.fn(),
  },
}));

const mockUseAuth = vi.mocked(useAuth);
const mockGetAll = vi.mocked(reprogramacionesService.getAll);
const mockResolve = vi.mocked(reprogramacionesService.resolve);

function mockUser(role: 'logistico' | 'repartidor' | 'admin') {
  mockUseAuth.mockReturnValue({
    user: {
      id: role === 'repartidor' ? '3' : role === 'admin' ? '1' : '2',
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

function buildSolicitud(
  overrides: Partial<Reprogramacion> = {},
): Reprogramacion {
  return {
    id: 1,
    idCoordinador: 2,
    idRepartidor: 3,
    idPedido: 4,
    idParada: 10,
    fechaSolicitada: '2026-12-07T11:00:00.000Z',
    fechaResultado: null,
    fechaReprogramada: null,
    resultado: null,
    pedido: {
      id: 4,
      destinatario: 'Ana Pérez',
      direccion: 'Calle 23 #10',
      estado: 'Pendiente',
      fechaPrevista: '2026-12-07T12:00:00.000Z',
      idRuta: 7,
      idParada: 10,
      idCentro: 1,
      idCoordinador: 2,
      centro: { id: 1, nombre: 'Centro Habana' },
    },
    repartidor: { idUser: 3, nombre: 'Luis Gómez' },
    coordinador: { idUser: 2, nombre: 'Carla Díaz' },
    ...overrides,
  };
}

describe('ReprogramacionesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetAll.mockResolvedValue([]);
    mockResolve.mockResolvedValue(
      buildSolicitud({ resultado: true, fechaResultado: '2026-12-07T12:00:00.000Z' }),
    );
  });

  it('shows the driver the requests sent from the route execution', async () => {
    mockUser('repartidor');
    mockGetAll.mockResolvedValue([
      buildSolicitud({
        resultado: true,
        fechaResultado: '2026-12-07T12:00:00.000Z',
        fechaReprogramada: '2026-12-20T09:00:00.000Z',
      }),
    ]);

    render(<ReprogramacionesPage />);

    expect(await screen.findByText('Parada #10')).toBeInTheDocument();
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('Aprobada')).toBeInTheDocument();
    expect(screen.queryByText('Nueva solicitud')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Enviar solicitud' }),
    ).not.toBeInTheDocument();
  });

  it('tells the driver when there are no requests yet', async () => {
    mockUser('repartidor');

    render(<ReprogramacionesPage />);

    expect(
      await screen.findByText('No has solicitado reprogramaciones.'),
    ).toBeInTheDocument();
  });

  it('shows the pending requests to the coordinator', async () => {
    mockUser('logistico');
    mockGetAll.mockResolvedValue([buildSolicitud()]);

    render(<ReprogramacionesPage />);

    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('Luis Gómez')).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
  });

  it('lets the coordinator approve a pending request with a new date', async () => {
    const user = userEvent.setup();
    mockUser('logistico');
    mockGetAll.mockResolvedValue([buildSolicitud()]);

    render(<ReprogramacionesPage />);

    const aprobar = await screen.findByRole('button', {
      name: 'Aprobar reprogramación 1',
    });
    expect(aprobar).toBeDisabled();

    const fecha = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const pad = (value: number) => String(value).padStart(2, '0');
    const valor = `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(
      fecha.getDate(),
    )}T10:00`;

    fireEvent.change(
      screen.getByLabelText('Fecha reprogramada para la parada 10'),
      { target: { value: valor } },
    );

    expect(aprobar).toBeEnabled();
    await user.click(aprobar);

    await waitFor(() => {
      expect(mockResolve).toHaveBeenCalledWith(1, true, expect.any(String));
    });
    expect(
      await screen.findByText(
        'Parada reprogramada: los pedidos vuelven a estar disponibles.',
      ),
    ).toBeInTheDocument();
  });

  it('groups the requests of the same stop into a single row', async () => {
    mockUser('logistico');
    mockGetAll.mockResolvedValue([
      buildSolicitud(),
      buildSolicitud({
        id: 2,
        idPedido: 5,
        pedido: {
          ...buildSolicitud().pedido,
          id: 5,
          destinatario: 'Luis Gómez',
          direccion: 'Calle 45 #12',
        },
      }),
    ]);

    render(<ReprogramacionesPage />);

    expect(
      await screen.findByText('Parada #10'),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Ana Pérez/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Luis Gómez/).length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('button', { name: /Aprobar reprogramación/ }),
    ).toHaveLength(1);
  });

  it('lets the administrator review requests without resolving them', async () => {
    mockUser('admin');
    mockGetAll.mockResolvedValue([buildSolicitud()]);

    render(<ReprogramacionesPage />);

    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Consulta las solicitudes de reprogramación de la operación.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Sin acciones')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Aprobar reprogramación/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Rechazar reprogramación/ }),
    ).not.toBeInTheDocument();
  });

  it('does not show a request creation form', () => {
    mockUser('logistico');

    render(<ReprogramacionesPage />);

    expect(
      screen.queryByRole('button', { name: 'Enviar solicitud' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Nueva solicitud')).not.toBeInTheDocument();
  });
});
