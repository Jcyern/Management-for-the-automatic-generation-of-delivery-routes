/**
 * Unit tests for the reprogramming page.
 *
 * Covers the driver request form and the coordinator resolution actions.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReprogramacionesPage } from './ReprogramacionesPage';
import { useAuth } from '../../../auth/context/AuthContext';
import { rutasService } from '../../../rutas/services/rutasService';
import { reprogramacionesService } from '../../services/reprogramacionesService';
import type { Ruta } from '../../../rutas/types/ruta';
import type { Reprogramacion } from '../../types/reprogramacion';

vi.mock('../../../auth/context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../../rutas/services/rutasService', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('../../../rutas/services/rutasService')
    >();
  return {
    ...actual,
    rutasService: {
      ...actual.rutasService,
      getMisRutas: vi.fn(),
    },
  };
});

vi.mock('../../services/reprogramacionesService', () => ({
  reprogramacionesService: {
    getAll: vi.fn(),
    create: vi.fn(),
    resolve: vi.fn(),
  },
}));

const mockUseAuth = vi.mocked(useAuth);
const mockGetAll = vi.mocked(reprogramacionesService.getAll);
const mockCreate = vi.mocked(reprogramacionesService.create);
const mockResolve = vi.mocked(reprogramacionesService.resolve);
const mockGetMisRutas = vi.mocked(rutasService.getMisRutas);

function mockUser(role: 'logistico' | 'repartidor') {
  mockUseAuth.mockReturnValue({
    user: {
      id: role === 'repartidor' ? '3' : '2',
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

function buildRuta(): Ruta {
  return {
    id: 7,
    estado: 'En_Curso',
    fechaRealizacion: '2026-12-07T10:00:00.000Z',
    cantidadTotalPedidos: 1,
    proporcionPedidosTipoEntrega: 100,
    idLogistico: 2,
    pedidos: [],
    zonasCubiertas: [],
    asignada: { idrepartidor: 3 },
    validada: null,
    realizada: null,
    paradas: [
      {
        id: 10,
        orden: 1,
        estadoEjecucion: null,
        observacionEntrega: null,
        distanciaDesdeAnteriorKm: 1.2,
        tiempoEstimadoMin: 5,
        pedidoAsociados: [
          {
            id: 4,
            destinatario: 'Ana Pérez',
            direccion: 'Calle 23 #10',
            prioridad: 'Media',
            tipoEntrega: 'Paqueteria',
            estado: 'Pendiente',
            fechaPrevista: '2026-12-07T12:00:00.000Z',
            fechaEntrega: null,
            idZona: 1,
            idCentro: 1,
            idCoordinador: 2,
          },
        ],
      },
    ],
  };
}

function buildSolicitud(
  overrides: Partial<Reprogramacion> = {},
): Reprogramacion {
  return {
    id: 1,
    idCoordinador: 2,
    idRepartidor: 3,
    idPedido: 4,
    fechaSolicitada: '2026-12-07T11:00:00.000Z',
    fechaResultado: null,
    resultado: null,
    pedido: {
      id: 4,
      destinatario: 'Ana Pérez',
      direccion: 'Calle 23 #10',
      estado: 'Pendiente',
      fechaPrevista: '2026-12-07T12:00:00.000Z',
      idRuta: 7,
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
    mockGetMisRutas.mockResolvedValue([buildRuta()]);
    mockCreate.mockResolvedValue(buildSolicitud());
    mockResolve.mockResolvedValue(
      buildSolicitud({ resultado: true, fechaResultado: '2026-12-07T12:00:00.000Z' }),
    );
  });

  it('lets a driver request a reschedule for an assigned order', async () => {
    const user = userEvent.setup();
    mockUser('repartidor');

    render(<ReprogramacionesPage />);

    const option = await screen.findByRole('option', {
      name: /Ana Pérez/,
    });
    await user.selectOptions(screen.getByLabelText('Pedido'), option);
    await user.click(
      screen.getByRole('button', { name: 'Enviar solicitud' }),
    );

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith({
        idCoordinador: 2,
        idPedido: 4,
      });
    });
    expect(
      await screen.findByText('Solicitud de reprogramación enviada.'),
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

  it('lets the coordinator approve a pending request', async () => {
    const user = userEvent.setup();
    mockUser('logistico');
    mockGetAll.mockResolvedValue([buildSolicitud()]);

    render(<ReprogramacionesPage />);

    await user.click(
      await screen.findByRole('button', {
        name: 'Aprobar reprogramación 1',
      }),
    );

    await waitFor(() => {
      expect(mockResolve).toHaveBeenCalledWith(1, true);
    });
    expect(
      await screen.findByText('Solicitud aprobada correctamente.'),
    ).toBeInTheDocument();
  });

  it('does not show the request form to coordinators', () => {
    mockUser('logistico');

    render(<ReprogramacionesPage />);

    expect(
      screen.queryByRole('button', { name: 'Enviar solicitud' }),
    ).not.toBeInTheDocument();
  });
});
