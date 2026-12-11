import { describe, expect, it, vi } from 'vitest';
import type { Mocked } from 'vitest';
import type {
  PedidoIncumplimientoDatos,
  ReprogramadorDatos,
  RutaRendimientoDatos,
} from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import { CompararReprogramadoresUseCase } from './CompararReprogramadoresUseCase.js';

function crearRepo(
  reprogramadores: ReprogramadorDatos[],
  rutas: RutaRendimientoDatos[],
  centros: number[] = [10],
): Mocked<ReporteRepositoryPort> {
  return {
    findCentrosAutorizados: vi.fn().mockResolvedValue(centros),
    listarRutasPorCentro: vi.fn(),
    listarPedidosParaDistribucion: vi.fn(),
    listarIncumplimientos: vi.fn<
      () => Promise<PedidoIncumplimientoDatos[]>
    >(),
    listarReprogramadores: vi.fn().mockResolvedValue(reprogramadores),
    listarRutasValidadas: vi.fn(),
    listarRutasParaRendimiento: vi.fn().mockResolvedValue(rutas),
    obtenerDatosComparativa: vi.fn(),
  };
}

function crearRuta(
  idRuta: number,
  idRepartidor: number,
  repartidor: string,
  paradas: Array<boolean | null>,
): RutaRendimientoDatos {
  return {
    idRuta,
    idRepartidor,
    repartidor,
    idFlota: 1,
    flota: 'Flota Centro',
    paradas: paradas.map((enTiempo, indice) => ({
      id: indice + 1,
      pedidos: [
        {
          id: indice + 1,
          estado: enTiempo === null ? 'pendiente' : 'entregado',
          prioridad: 'media',
          fechaPrevista: new Date('2026-01-10T12:00:00Z'),
          fechaEntrega:
            enTiempo === null
              ? null
              : new Date(
                  enTiempo
                    ? '2026-01-10T11:00:00Z'
                    : '2026-01-10T14:00:00Z',
                ),
        },
      ],
    })),
  };
}

describe('CompararReprogramadoresUseCase', () => {
  it('compara cada repartidor con el promedio de su flota', async () => {
    const repo = crearRepo(
      [
        {
          idRepartidor: 1,
          repartidor: 'Ana',
          idFlota: 1,
          flota: 'Flota Centro',
          reprogramaciones: 3,
        },
        {
          idRepartidor: 2,
          repartidor: 'Luis',
          idFlota: 1,
          flota: 'Flota Centro',
          reprogramaciones: 1,
        },
      ],
      [
        crearRuta(1, 1, 'Ana', [true, false]),
        crearRuta(2, 2, 'Luis', [true, true]),
      ],
    );
    const useCase = new CompararReprogramadoresUseCase(repo);

    const resultado = await useCase.execute(
      {},
      { idUsuario: 3, esAdmin: false },
    );

    expect(repo.listarReprogramadores.mock.calls[0]?.[0]).toEqual({
      idCentros: [10],
    });
    expect(resultado[0]).toMatchObject({
      idRepartidor: 1,
      repartidor: 'Ana',
      reprogramaciones: 3,
      rutasAsignadas: 1,
      paradasAsignadas: 2,
      paradasEnTiempo: 1,
      tasaATiempo: 50,
      promedioFlota: 75,
      diferencia: -25,
    });
    expect(resultado[1]).toMatchObject({
      idRepartidor: 2,
      tasaATiempo: 100,
      promedioFlota: 75,
      diferencia: 25,
    });
  });

  it('usa cero cuando el repartidor no tiene rutas en el periodo', async () => {
    const repo = crearRepo(
      [
        {
          idRepartidor: 3,
          repartidor: 'Eva',
          idFlota: 1,
          flota: 'Flota Centro',
          reprogramaciones: 2,
        },
      ],
      [crearRuta(1, 1, 'Ana', [true])],
    );
    const useCase = new CompararReprogramadoresUseCase(repo);

    const resultado = await useCase.execute(
      {},
      { idUsuario: 3, esAdmin: false },
    );

    expect(resultado[0]).toMatchObject({
      idRepartidor: 3,
      rutasAsignadas: 0,
      tasaATiempo: 0,
      promedioFlota: 100,
      diferencia: -100,
    });
  });
});
