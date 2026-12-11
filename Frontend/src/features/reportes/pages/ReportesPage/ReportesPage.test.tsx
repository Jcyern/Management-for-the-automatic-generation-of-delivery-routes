import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ReportesPage } from './ReportesPage';
import { reportesService } from '../../services/reportesService';

vi.mock('../../services/reportesService', () => ({
  reportesService: {
    getRutasPorCentro: vi.fn(),
    getPedidosPorTipoUrgencia: vi.fn(),
    getTopIncumplimiento: vi.fn(),
    getComparacionReprogramadores: vi.fn(),
    getRutasValidadas: vi.fn(),
    getRendimientoRepartidores: vi.fn(),
    getComparativa: vi.fn(),
  },
}));

const mockGetRutasPorCentro = vi.mocked(
  reportesService.getRutasPorCentro,
);
const mockGetPedidos = vi.mocked(
  reportesService.getPedidosPorTipoUrgencia,
);
const mockGetTop = vi.mocked(reportesService.getTopIncumplimiento);
const mockGetReprogramadores = vi.mocked(
  reportesService.getComparacionReprogramadores,
);
const mockGetValidadas = vi.mocked(reportesService.getRutasValidadas);
const mockGetRendimiento = vi.mocked(
  reportesService.getRendimientoRepartidores,
);

describe('ReportesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetRutasPorCentro.mockResolvedValue([]);
    mockGetPedidos.mockResolvedValue({
      totalPedidos: 4,
      tasaIncumplimiento: 25,
      porTipo: [
        { etiqueta: 'Paquetería', cantidad: 2, porcentaje: 50 },
        { etiqueta: 'Perecederos', cantidad: 1, porcentaje: 25 },
        { etiqueta: 'Documentos', cantidad: 1, porcentaje: 25 },
        { etiqueta: 'Sin clasificar', cantidad: 0, porcentaje: 0 },
      ],
      porPrioridad: [
        { etiqueta: 'Baja', cantidad: 1, porcentaje: 25 },
        { etiqueta: 'Media', cantidad: 1, porcentaje: 25 },
        { etiqueta: 'Urgente', cantidad: 2, porcentaje: 50 },
      ],
    });
    mockGetTop.mockResolvedValue([
      {
        idPedido: 5,
        destinatario: 'Luis Gómez',
        idCentro: 1,
        centro: 'Centro Habana',
        idCoordinador: 2,
        coordinador: 'Marta Díaz',
        zona: 'Centro',
        prioridad: 'media',
        entregasFallidas: 1,
        reprogramaciones: 1,
        incumplimientos: 2,
        tasaIncumplimiento: 100,
      },
    ]);
    mockGetReprogramadores.mockResolvedValue([
      {
        idRepartidor: 7,
        repartidor: 'Eva Ruiz',
        idFlota: 2,
        flota: 'Flota Norte',
        reprogramaciones: 4,
        rutasAsignadas: 2,
        paradasAsignadas: 4,
        paradasEnTiempo: 2,
        tasaATiempo: 50,
        promedioFlota: 75,
        diferencia: -25,
      },
    ]);
    mockGetValidadas.mockResolvedValue([]);
    mockGetRendimiento.mockResolvedValue([]);
  });

  it('muestra la distribución por tipo y urgencia', async () => {
    render(
      <MemoryRouter>
        <ReportesPage />
      </MemoryRouter>,
    );

    await userEvent.click(
      screen.getByRole('tab', { name: 'Tipos y urgencia' }),
    );

    expect(await screen.findByText('Pedidos únicos')).toBeInTheDocument();
    expect(screen.getAllByText('4').length).toBeGreaterThan(0);
    expect(screen.getByText('Paquetería')).toBeInTheDocument();
    expect(screen.getByText('Urgente')).toBeInTheDocument();
    expect(mockGetPedidos).toHaveBeenCalled();
  });

  it('muestra el top de incumplimiento con su tasa', async () => {
    render(
      <MemoryRouter>
        <ReportesPage />
      </MemoryRouter>,
    );

    await userEvent.click(
      screen.getByRole('tab', { name: 'Top incumplimiento' }),
    );

    expect(await screen.findByText('Luis Gómez')).toBeInTheDocument();
    expect(screen.getByText('Marta Díaz')).toBeInTheDocument();
    expect(screen.getByText('100.00%')).toBeInTheDocument();
  });

  it('compara reprogramadores con el promedio de su flota', async () => {
    render(
      <MemoryRouter>
        <ReportesPage />
      </MemoryRouter>,
    );

    await userEvent.click(
      screen.getByRole('tab', {
        name: 'Comparación de reprogramadores',
      }),
    );

    expect(await screen.findByText('Eva Ruiz')).toBeInTheDocument();
    expect(screen.getByText('Flota Norte')).toBeInTheDocument();
    expect(screen.getByText('-25.00%')).toBeInTheDocument();
  });
});
