import { render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { centrosService } from '../../../../centros/services/centrosService';
import { rutasService } from '../../../../rutas/services/rutasService';
import { SupervisorHome } from './SupervisorHome';

vi.mock('../../../../rutas/services/rutasService', () => ({
  rutasService: { getAll: vi.fn() },
}));

vi.mock('../../../../centros/services/centrosService', () => ({
  centrosService: { getAll: vi.fn() },
}));

const getAllRutas = vi.mocked(rutasService.getAll);
const getAllCentros = vi.mocked(centrosService.getAll);

const rutas = [
  { id: 1, estado: 'Pendiente', validada: null },
  { id: 2, estado: 'En_Curso', validada: { idSupervisor: 1 } },
  { id: 3, estado: 'En_Curso', validada: { idSupervisor: 1 } },
];

const centros = [{ id: 1 }, { id: 2 }];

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

describe('SupervisorHome', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra las métricas reales del supervisor', async () => {
    getAllRutas.mockResolvedValue(rutas as never);
    getAllCentros.mockResolvedValue(centros as never);

    render(
      <MemoryRouter>
        <SupervisorHome />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(cardValue('Rutas por validar')).toBe('1');
    });

    expect(cardValue('Rutas activas')).toBe('2');
    expect(cardValue('Centros supervisados')).toBe('2');
  });

  it('muestra un guion mientras las métricas cargan', () => {
    getAllRutas.mockReturnValue(new Promise(() => {}));
    getAllCentros.mockReturnValue(new Promise(() => {}));

    render(
      <MemoryRouter>
        <SupervisorHome />
      </MemoryRouter>,
    );

    expect(cardValue('Rutas por validar')).toBe('—');
    expect(cardValue('Rutas activas')).toBe('—');
    expect(cardValue('Centros supervisados')).toBe('—');
  });

  it('deja en guion solo la métrica que falla', async () => {
    getAllRutas.mockRejectedValue(new Error('falló rutas'));
    getAllCentros.mockResolvedValue(centros as never);

    render(
      <MemoryRouter>
        <SupervisorHome />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(cardValue('Centros supervisados')).toBe('2');
    });

    expect(cardValue('Rutas por validar')).toBe('—');
    expect(cardValue('Rutas activas')).toBe('—');
  });
});
