import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pedidosService } from '../../../../pedidos/services/pedidosService';
import { reprogramacionesService } from '../../../../reprogramaciones/services/reprogramacionesService';
import { rutasService } from '../../../../rutas/services/rutasService';
import { CoordinadorHome } from './LogisticoHome';

vi.mock('../../../../pedidos/services/pedidosService', () => ({
  pedidosService: { getAll: vi.fn() },
}));

vi.mock('../../../../rutas/services/rutasService', () => ({
  rutasService: { getAll: vi.fn() },
}));

vi.mock('../../../../reprogramaciones/services/reprogramacionesService', () => ({
  reprogramacionesService: { getAll: vi.fn() },
}));

const getAllPedidos = vi.mocked(pedidosService.getAll);
const getAllRutas = vi.mocked(rutasService.getAll);
const getAllReprogramaciones = vi.mocked(reprogramacionesService.getAll);

const pedidos = [
  { id: 1, estado: 'pendiente' },
  { id: 2, estado: 'entregado' },
  { id: 3, estado: 'pendiente' },
];

const rutas = [
  { id: 1, estado: 'En_Curso' },
  { id: 2, estado: 'Pendiente' },
];

const reprogramaciones = [
  { id: 1, resultado: null },
  { id: 2, resultado: true },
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

describe('CoordinadorHome', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra las métricas reales del logístico', async () => {
    getAllPedidos.mockResolvedValue(pedidos as never);
    getAllRutas.mockResolvedValue(rutas as never);
    getAllReprogramaciones.mockResolvedValue(reprogramaciones as never);

    render(
      <MemoryRouter>
        <CoordinadorHome />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(cardValue('Pedidos pendientes')).toBe('2');
    });

    expect(cardValue('Rutas generadas')).toBe('2');
    expect(screen.getByText('1 en ejecución')).toBeInTheDocument();
    expect(cardValue('Reprogramaciones')).toBe('1');
  });

  it('muestra un guion mientras las métricas cargan', () => {
    getAllPedidos.mockReturnValue(new Promise(() => {}));
    getAllRutas.mockReturnValue(new Promise(() => {}));
    getAllReprogramaciones.mockReturnValue(new Promise(() => {}));

    render(
      <MemoryRouter>
        <CoordinadorHome />
      </MemoryRouter>,
    );

    expect(cardValue('Pedidos pendientes')).toBe('—');
    expect(cardValue('Rutas generadas')).toBe('—');
    expect(cardValue('Reprogramaciones')).toBe('—');
  });

  it('deja en guion solo la métrica que falla', async () => {
    getAllPedidos.mockRejectedValue(new Error('falló pedidos'));
    getAllRutas.mockResolvedValue(rutas as never);
    getAllReprogramaciones.mockResolvedValue(reprogramaciones as never);

    render(
      <MemoryRouter>
        <CoordinadorHome />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(cardValue('Rutas generadas')).toBe('2');
    });

    expect(cardValue('Pedidos pendientes')).toBe('—');
    expect(cardValue('Reprogramaciones')).toBe('1');
  });
});
