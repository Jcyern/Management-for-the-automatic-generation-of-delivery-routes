import { describe, expect, it, vi } from 'vitest';
import type { Mocked } from 'vitest';
import type { PedidoDistribucionDatos } from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import { ObtenerPedidosPorTipoUrgenciaUseCase } from './ObtenerPedidosPorTipoUrgenciaUseCase.js';

function crearPedido(
  overrides: Partial<PedidoDistribucionDatos> = {},
): PedidoDistribucionDatos {
  return {
    tipoEntrega: 'paqueteria',
    prioridad: 'media',
    estado: 'entregado',
    tieneReprogramacion: false,
    ...overrides,
  };
}

function crearRepo(
  pedidos: PedidoDistribucionDatos[],
  centros: number[] = [10],
): Mocked<ReporteRepositoryPort> {
  return {
    findCentrosAutorizados: vi.fn().mockResolvedValue(centros),
    listarRutasPorCentro: vi.fn(),
    listarPedidosParaDistribucion: vi.fn().mockResolvedValue(pedidos),
    listarIncumplimientos: vi.fn(),
    listarReprogramadores: vi.fn(),
    listarRutasValidadas: vi.fn(),
    listarRutasParaRendimiento: vi.fn(),
    obtenerDatosComparativa: vi.fn(),
  };
}

describe('ObtenerPedidosPorTipoUrgenciaUseCase', () => {
  it('distribuye pedidos únicos por tipo y urgencia', async () => {
    const repo = crearRepo([
      crearPedido(),
      crearPedido({ prioridad: 'urgente', estado: 'fallido' }),
      crearPedido({
        tipoEntrega: 'perecederos',
        prioridad: 'baja',
        tieneReprogramacion: true,
      }),
      crearPedido({
        tipoEntrega: 'documentos',
        prioridad: 'urgente',
      }),
    ]);
    const useCase = new ObtenerPedidosPorTipoUrgenciaUseCase(repo);

    const resultado = await useCase.execute(
      {},
      { idUsuario: 3, esAdmin: false },
    );

    expect(
      repo.listarPedidosParaDistribucion.mock.calls[0]?.[0],
    ).toEqual({ idCentros: [10] });
    expect(resultado.totalPedidos).toBe(4);
    expect(resultado.tasaIncumplimiento).toBe(50);
    expect(resultado.porTipo).toEqual([
      { etiqueta: 'Paquetería', cantidad: 2, porcentaje: 50 },
      { etiqueta: 'Perecederos', cantidad: 1, porcentaje: 25 },
      { etiqueta: 'Documentos', cantidad: 1, porcentaje: 25 },
      { etiqueta: 'Sin clasificar', cantidad: 0, porcentaje: 0 },
    ]);
    expect(resultado.porPrioridad).toEqual([
      { etiqueta: 'Baja', cantidad: 1, porcentaje: 25 },
      { etiqueta: 'Media', cantidad: 1, porcentaje: 25 },
      { etiqueta: 'Urgente', cantidad: 2, porcentaje: 50 },
    ]);
  });

  it('devuelve distribuciones vacías cuando no hay pedidos', async () => {
    const useCase = new ObtenerPedidosPorTipoUrgenciaUseCase(crearRepo([]));

    const resultado = await useCase.execute(
      {},
      { idUsuario: 3, esAdmin: true },
    );

    expect(resultado.totalPedidos).toBe(0);
    expect(resultado.tasaIncumplimiento).toBe(0);
    expect(resultado.porTipo).toHaveLength(4);
    expect(resultado.porPrioridad).toHaveLength(3);
    expect(resultado.porTipo.every((fila) => fila.cantidad === 0)).toBe(
      true,
    );
  });

  it('no consulta pedidos sin centros autorizados', async () => {
    const repo = crearRepo([], []);
    const useCase = new ObtenerPedidosPorTipoUrgenciaUseCase(repo);

    const resultado = await useCase.execute(
      {},
      { idUsuario: 3, esAdmin: false },
    );

    expect(resultado).toEqual({
      totalPedidos: 0,
      porTipo: [],
      porPrioridad: [],
      tasaIncumplimiento: 0,
    });
    expect(repo.listarPedidosParaDistribucion.mock.calls).toHaveLength(0);
  });
});
