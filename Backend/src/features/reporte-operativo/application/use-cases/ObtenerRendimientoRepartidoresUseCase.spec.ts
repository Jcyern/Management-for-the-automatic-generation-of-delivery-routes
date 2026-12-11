import { describe, expect, it, vi } from 'vitest';
import type { Mocked } from 'vitest';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import type { RutaRendimientoDatos } from '../dto/ReporteDtos.js';
import { ObtenerRendimientoRepartidoresUseCase } from './ObtenerRendimientoRepartidoresUseCase.js';

function crearRepo(
  rutas: RutaRendimientoDatos[],
  centros: number[] = [10],
): Mocked<ReporteRepositoryPort> {
  return {
    findCentrosAutorizados: vi.fn().mockResolvedValue(centros),
    listarRutasPorCentro: vi.fn(),
    listarPedidosParaDistribucion: vi.fn(),
    listarIncumplimientos: vi.fn(),
    listarReprogramadores: vi.fn(),
    listarRutasValidadas: vi.fn(),
    listarRutasParaRendimiento: vi.fn().mockResolvedValue(rutas),
    obtenerDatosComparativa: vi.fn(),
  };
}

describe('ObtenerRendimientoRepartidoresUseCase', () => {
  it('calcula la tasa con paradas en tiempo sobre paradas asignadas', async () => {
    const repo = crearRepo([
      {
        idRuta: 1,
        idRepartidor: 7,
        repartidor: 'Ana',
        idFlota: 1,
        flota: 'Flota Centro',
        paradas: [
          {
            id: 1,
            pedidos: [
              {
                id: 1,
                estado: 'entregado',
                prioridad: 'media',
                fechaPrevista: new Date('2026-01-10T12:00:00Z'),
                fechaEntrega: new Date('2026-01-10T10:00:00Z'),
              },
            ],
          },
          {
            id: 2,
            pedidos: [
              {
                id: 2,
                estado: 'entregado',
                prioridad: 'media',
                fechaPrevista: new Date('2026-01-10T12:00:00Z'),
                fechaEntrega: new Date('2026-01-10T14:00:00Z'),
              },
            ],
          },
          {
            id: 3,
            pedidos: [
              {
                id: 3,
                estado: 'pendiente',
                prioridad: 'media',
                fechaPrevista: new Date('2026-01-10T12:00:00Z'),
                fechaEntrega: null,
              },
            ],
          },
        ],
      },
    ]);
    const useCase = new ObtenerRendimientoRepartidoresUseCase(repo);

    const resultado = await useCase.execute(
      {},
      { idUsuario: 3, esAdmin: false },
    );

    expect(resultado).toEqual([
      {
        idRepartidor: 7,
        repartidor: 'Ana',
        rutasAsignadas: 1,
        paradasAsignadas: 3,
        paradasEnTiempo: 1,
        tasaATiempo: 33.33,
      },
    ]);
  });

  it('aplica la prioridad y el alcance de centros del supervisor', async () => {
    const repo = crearRepo([
      {
        idRuta: 2,
        idRepartidor: 8,
        repartidor: 'Luis',
        idFlota: 1,
        flota: 'Flota Centro',
        paradas: [
          {
            id: 4,
            pedidos: [
              {
                id: 4,
                estado: 'entregado',
                prioridad: 'urgente',
                fechaPrevista: new Date('2026-01-10T12:00:00Z'),
                fechaEntrega: new Date('2026-01-10T11:00:00Z'),
              },
              {
                id: 5,
                estado: 'entregado',
                prioridad: 'baja',
                fechaPrevista: new Date('2026-01-10T12:00:00Z'),
                fechaEntrega: new Date('2026-01-10T15:00:00Z'),
              },
            ],
          },
        ],
      },
    ]);
    const useCase = new ObtenerRendimientoRepartidoresUseCase(repo);

    const resultado = await useCase.execute(
      { prioridad: 'urgente' },
      { idUsuario: 3, esAdmin: false },
    );

    expect(repo.listarRutasParaRendimiento.mock.calls[0]?.[0]).toEqual({
      prioridad: 'urgente',
      idCentros: [10],
    });
    expect(resultado[0]?.tasaATiempo).toBe(100);
  });

  it('rechaza un centro no autorizado para el supervisor', async () => {
    const repo = crearRepo([], [10]);
    const useCase = new ObtenerRendimientoRepartidoresUseCase(repo);

    await expect(
      useCase.execute(
        { idCentro: 99 },
        { idUsuario: 3, esAdmin: false },
      ),
    ).rejects.toThrow('No estás autorizado');
  });
});
