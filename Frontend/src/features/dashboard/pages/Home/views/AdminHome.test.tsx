import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { centrosService } from '../../../../centros/services/centrosService';
import { reprogramacionesService } from '../../../../reprogramaciones/services/reprogramacionesService';
import { usuariosService } from '../../../../usuarios/services/usuariosService';
import { AdminHome } from './AdminHome';

vi.mock('../../../../centros/services/centrosService', () => ({
  centrosService: { getAll: vi.fn() },
}));

vi.mock('../../../../reprogramaciones/services/reprogramacionesService', () => ({
  reprogramacionesService: { getAll: vi.fn() },
}));

vi.mock('../../../../usuarios/services/usuariosService', () => ({
  usuariosService: { getAll: vi.fn() },
}));

const getAllUsuarios = vi.mocked(usuariosService.getAll);
const getAllCentros = vi.mocked(centrosService.getAll);
const getAllReprogramaciones = vi.mocked(reprogramacionesService.getAll);

const usuarios = [
  { id: 8, rol: 'administrador' },
  { id: 9, rol: 'logistico' },
  { id: 10, rol: 'supervisor' },
  { id: 11, rol: 'repartidor' },
];

const centros = [
  { id: 2, zonas: [{ id: 2 }] },
  { id: 5, zonas: [{ id: 6 }] },
  { id: 6, zonas: [{ id: 1 }, { id: 3 }, { id: 5 }] },
  { id: 7, zonas: [{ id: 2 }, { id: 4 }, { id: 6 }] },
];

const reprogramaciones = [
  { id: 1, resultado: true },
  { id: 2, resultado: false },
  { id: 3, resultado: null },
  { id: 4, resultado: null },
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

describe('AdminHome', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra las métricas reales del sistema', async () => {
    getAllUsuarios.mockResolvedValue(usuarios as never);
    getAllCentros.mockResolvedValue(centros as never);
    getAllReprogramaciones.mockResolvedValue(reprogramaciones as never);

    render(
      <MemoryRouter>
        <AdminHome />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(cardValue('Usuarios registrados')).toBe('4');
    });

    expect(cardValue('Centros de distribución')).toBe('4');
    expect(screen.getByText('6 zonas cubiertas')).toBeInTheDocument();
    expect(cardValue('Reprogramaciones pendientes')).toBe('2');
  });

  it('muestra un guion mientras las métricas cargan', () => {
    getAllUsuarios.mockReturnValue(new Promise(() => {}));
    getAllCentros.mockReturnValue(new Promise(() => {}));
    getAllReprogramaciones.mockReturnValue(new Promise(() => {}));

    render(
      <MemoryRouter>
        <AdminHome />
      </MemoryRouter>,
    );

    expect(cardValue('Usuarios registrados')).toBe('—');
    expect(cardValue('Centros de distribución')).toBe('—');
    expect(cardValue('Reprogramaciones pendientes')).toBe('—');
  });

  it('deja en guion solo la métrica que falla', async () => {
    getAllUsuarios.mockRejectedValue(new Error('falló usuarios'));
    getAllCentros.mockResolvedValue(centros as never);
    getAllReprogramaciones.mockResolvedValue(reprogramaciones as never);

    render(
      <MemoryRouter>
        <AdminHome />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(cardValue('Centros de distribución')).toBe('4');
    });

    expect(cardValue('Usuarios registrados')).toBe('—');
    expect(screen.getByText('6 zonas cubiertas')).toBeInTheDocument();
    expect(cardValue('Reprogramaciones pendientes')).toBe('2');
  });
});
