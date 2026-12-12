import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../../../../auth/context/AuthContext';
import { reprogramacionesService } from '../../../../reprogramaciones/services/reprogramacionesService';
import { rutasService } from '../../../../rutas/services/rutasService';
import { RepartidorHome } from './RepartidorHome';

vi.mock('../../../../auth/context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../../../rutas/services/rutasService', () => ({
  rutasService: { getMisRutas: vi.fn() },
}));

vi.mock('../../../../reprogramaciones/services/reprogramacionesService', () => ({
  reprogramacionesService: { getAll: vi.fn() },
}));

const getMisRutas = vi.mocked(rutasService.getMisRutas);
const getAllReprogramaciones = vi.mocked(reprogramacionesService.getAll);
const mockUseAuth = vi.mocked(useAuth);

const rutas = [
  {
    id: 1,
    estado: 'Terminada',
    paradas: [
      {
        pedidoAsociados: [{ estado: 'Entregado' }, { estado: 'En_Ruta' }],
      },
    ],
  },
  {
    id: 2,
    estado: 'En_Curso',
    paradas: [{ pedidoAsociados: [{ estado: 'Fallido' }] }],
  },
];

const reprogramaciones = [
  { id: 1, resultado: null },
  { id: 2, resultado: true },
  { id: 3, resultado: null },
];

/** Reads the main value rendered inside the card with the given label. */
function cardValue(label: string): string | null {
  const statsGrid = document.querySelector('.home-stats');
  if (!statsGrid) return null;

  const labelNode = Array.from(
    statsGrid.querySelectorAll('.stat-card-label'),
  ).find((node) => node.textContent === label);

  const card = labelNode?.closest('.stat-card');
  return card?.querySelector('.stat-card-value')?.textContent ?? null;
}

describe('RepartidorHome', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: {
        id: '11',
        name: 'Alejandro',
        email: 'repartidor@rutas.local',
        role: 'repartidor',
        flotaId: 2,
        flotaNombre: 'Habana Del Este',
      },
      token: 'token',
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
  });

  it('muestra las métricas reales del repartidor', async () => {
    getMisRutas.mockResolvedValue(rutas as never);
    getAllReprogramaciones.mockResolvedValue(reprogramaciones as never);

    render(
      <MemoryRouter>
        <RepartidorHome />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(cardValue('Rutas asignadas')).toBe('2');
    });

    expect(screen.getByText('1 en ejecución')).toBeInTheDocument();
    expect(screen.getByText('Habana Del Este')).toBeInTheDocument();
    expect(screen.getByText('Mi flota')).toBeInTheDocument();
    expect(cardValue('Entregas pendientes')).toBe('1');
    expect(screen.getByText('de 3 programadas')).toBeInTheDocument();
    expect(cardValue('Reprogramaciones')).toBe('2');
  });

  it('oculta la flota cuando el repartidor no tiene una asignada', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: '11',
        name: 'Alejandro',
        email: 'repartidor@rutas.local',
        role: 'repartidor',
      },
      token: 'token',
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    getMisRutas.mockReturnValue(new Promise(() => {}));
    getAllReprogramaciones.mockReturnValue(new Promise(() => {}));

    render(
      <MemoryRouter>
        <RepartidorHome />
      </MemoryRouter>,
    );

    expect(screen.queryByText('Mi flota')).not.toBeInTheDocument();
  });

  it('muestra un guion mientras las métricas cargan', () => {
    getMisRutas.mockReturnValue(new Promise(() => {}));
    getAllReprogramaciones.mockReturnValue(new Promise(() => {}));

    render(
      <MemoryRouter>
        <RepartidorHome />
      </MemoryRouter>,
    );

    expect(cardValue('Rutas asignadas')).toBe('—');
    expect(cardValue('Entregas pendientes')).toBe('—');
    expect(cardValue('Reprogramaciones')).toBe('—');
  });

  it('deja en guion solo las métricas que fallan', async () => {
    getMisRutas.mockRejectedValue(new Error('falló rutas'));
    getAllReprogramaciones.mockResolvedValue(reprogramaciones as never);

    render(
      <MemoryRouter>
        <RepartidorHome />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(cardValue('Reprogramaciones')).toBe('2');
    });

    expect(cardValue('Rutas asignadas')).toBe('—');
    expect(cardValue('Entregas pendientes')).toBe('—');
  });
});
