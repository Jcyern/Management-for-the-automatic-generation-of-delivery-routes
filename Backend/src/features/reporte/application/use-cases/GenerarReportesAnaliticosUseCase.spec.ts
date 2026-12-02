import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { Mocked } from 'vitest';
import { GenerarReportesAnaliticosUseCase } from './GenerarReportesAnaliticosUseCase.js';
import type { ReporteQueryPort } from '../ports/ReporteQueryPort.js';

describe('GenerarReportesAnaliticosUseCase', () => {
  let useCase: GenerarReportesAnaliticosUseCase;
  let mockQueryPort: Mocked<ReporteQueryPort>;

  beforeEach(() => {
    mockQueryPort = {
      rutasPorCentro: vi.fn(),
      pedidosMasGestionados: vi.fn(),
      rutasValidadas: vi.fn(),
      desempenoRepartidor: vi.fn(),
      topIncumplimiento: vi.fn(),
      comparacionReprogramadores: vi.fn(),
    };
    useCase = new GenerarReportesAnaliticosUseCase(mockQueryPort);
  });

  it('obtiene el top 10 de incumplimiento desde el puerto', async () => {
    const mockData = [{ idPedido: 1, tasa: 50 }];
    mockQueryPort.topIncumplimiento.mockResolvedValue(mockData);

    const res = await useCase.topIncumplimiento();
    
    expect(res).toEqual(mockData);
    expect(mockQueryPort.topIncumplimiento).toHaveBeenCalledOnce();
  });

  it('obtiene pedidos más gestionados de un centro', async () => {
    mockQueryPort.pedidosMasGestionados.mockResolvedValue([]);
    await useCase.pedidosMasGestionados(5);
    
    expect(mockQueryPort.pedidosMasGestionados).toHaveBeenCalledWith(5);
  });
});