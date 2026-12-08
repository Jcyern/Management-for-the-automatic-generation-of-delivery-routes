import { describe, expect, it, vi } from 'vitest';
import type { Mocked } from 'vitest';
import type {
  PedidoIncumplimientoDatos,
  RutaRendimientoDatos,
} from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import { ObtenerTopIncumplimientoUseCase } from './ObtenerTopIncumplimientoUseCase.js';

function crearPedido(
  idPedido: number,
  totalInclusiones: number,
  entregasFallidas: number,
  reprogramaciones: number,
): PedidoIncumplimientoDatos {
  return {
    idPedido,
    destinatario: `Pedido ${idPedido}`,
    idCentro: 10,
    centro: 'Centro Habana',
    idCoordinador: 4,
    coordinador: 'Marta',
    zona: 'Vedado',
    prioridad: 'media',
    totalInclusiones,
    entregasFallidas,
    reprogramaciones,
  };
}

function crearRepo(
  pedidos: PedidoIncumplimientoDatos[],
  centros: number[] = [10],
): Mocked<ReporteRepositoryPort> {
  return {
    findCentrosAutorizados: vi.fn().mockResolvedValue(centros),
    listarRutasPorCentro: vi.fn(),
    listarPedidosMasGestionados: vi.fn(),
    listarIncumplimientos: vi.fn().mockResolvedValue(pedidos),
    listarReprogramadores: vi.fn(),
    listarRutasValidadas: vi.fn(),
    listarRutasParaRendimiento: vi.fn<
      () => Promise<RutaRendimientoDatos[]>
    >(),
    obtenerDatosComparativa: vi.fn(),
  };
}

describe('ObtenerTopIncumplimientoUseCase', () => {
  it('calcula la tasa y ordena de mayor a menor', async () => {
    const repo = crearRepo([
      crearPedido(1, 4, 1, 0),
      crearPedido(2, 2, 1, 1),
      crearPedido(3, 5, 0, 1),
    ]);
    const useCase = new ObtenerTopIncumplimientoUseCase(repo);

    const resultado = await useCase.execute(
      {},
      { idUsuario: 3, esAdmin: false },
    );

    expect(repo.listarIncumplimientos.mock.calls[0]?.[0]).toEqual({
      idCentros: [10],
    });
    expect(resultado[0]).toMatchObject({
      idPedido: 2,
      incumplimientos: 2,
      tasaIncumplimiento: 100,
    });
    expect(resultado.map((fila) => fila.idPedido)).toEqual([2, 1, 3]);
  });

  it('limita el resultado a diez pedidos', async () => {
    const pedidos = Array.from({ length: 12 }, (_, indice) =>
      crearPedido(indice + 1, 10, 0, indice + 1),
    );
    const useCase = new ObtenerTopIncumplimientoUseCase(
      crearRepo(pedidos),
    );

    const resultado = await useCase.execute(
      {},
      { idUsuario: 3, esAdmin: false },
    );

    expect(resultado).toHaveLength(10);
    expect(resultado[0]?.idPedido).toBe(12);
  });

  it('no consulta incumplimientos sin centros autorizados', async () => {
    const repo = crearRepo([], []);
    const useCase = new ObtenerTopIncumplimientoUseCase(repo);

    const resultado = await useCase.execute(
      {},
      { idUsuario: 3, esAdmin: false },
    );

    expect(resultado).toEqual([]);
    expect(repo.listarIncumplimientos.mock.calls).toHaveLength(0);
  });
});
