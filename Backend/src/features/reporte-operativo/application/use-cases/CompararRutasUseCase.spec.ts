import { describe, expect, it, vi } from 'vitest';
import type { Mocked } from 'vitest';
import type { CentroComparativaDatos } from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import { CompararRutasUseCase } from './CompararRutasUseCase.js';

const datos: CentroComparativaDatos[] = [
  {
    idCentro: 1,
    nombre: 'Centro Habana',
    pedidos: [
      {
        idZona: 10,
        zona: 'Vedado',
        prioridad: 'baja',
        tipoEntrega: 'paqueteria',
        idRuta: 1,
      },
      {
        idZona: 10,
        zona: 'Vedado',
        prioridad: 'media',
        tipoEntrega: 'sin_clasificar',
        idRuta: 1,
      },
      {
        idZona: 20,
        zona: 'Centro',
        prioridad: 'urgente',
        tipoEntrega: 'documentos',
        idRuta: null,
      },
    ],
    rutas: [{ proporcionPedidosTipoEntrega: 50, cantidadTotalPedidos: 2 }],
  },
];

function crearRepo(
  centros: CentroComparativaDatos[] = datos,
  autorizados: number[] = [1],
): Mocked<ReporteRepositoryPort> {
  return {
    findCentrosAutorizados: vi.fn().mockResolvedValue(autorizados),
    listarRutasPorCentro: vi.fn(),
    listarPedidosParaDistribucion: vi.fn(),
    listarIncumplimientos: vi.fn(),
    listarReprogramadores: vi.fn(),
    listarRutasValidadas: vi.fn(),
    listarRutasParaRendimiento: vi.fn(),
    obtenerDatosComparativa: vi.fn().mockResolvedValue(centros),
  };
}

describe('CompararRutasUseCase', () => {
  it('calcula distribuciones y cumplimiento por centro', async () => {
    const repo = crearRepo();
    const useCase = new CompararRutasUseCase(repo);

    const resultado = await useCase.execute(
      [1],
      { idUsuario: 3, esAdmin: false },
    );

    expect(resultado).toHaveLength(1);
    expect(resultado[0]).toMatchObject({
      idCentro: 1,
      nombre: 'Centro Habana',
      totalPedidos: 3,
      totalPedidosEnRuta: 2,
      totalRutas: 1,
    });
    expect(resultado[0]?.distribucionZonas).toEqual([
      { etiqueta: 'Vedado', cantidad: 2, porcentaje: 66.67 },
      { etiqueta: 'Centro', cantidad: 1, porcentaje: 33.33 },
    ]);
    expect(resultado[0]?.distribucionPrioridades).toEqual([
      { etiqueta: 'Baja', cantidad: 1, porcentaje: 33.33 },
      { etiqueta: 'Media', cantidad: 1, porcentaje: 33.33 },
      { etiqueta: 'Urgente', cantidad: 1, porcentaje: 33.33 },
    ]);
    expect(resultado[0]?.distribucionTipos).toEqual([
      { etiqueta: 'Paquetería', cantidad: 1, porcentaje: 50 },
      { etiqueta: 'Perecederos', cantidad: 0, porcentaje: 0 },
      { etiqueta: 'Documentos', cantidad: 0, porcentaje: 0 },
      { etiqueta: 'Sin clasificar', cantidad: 1, porcentaje: 50 },
    ]);
    expect(resultado[0]?.cumplimiento).toEqual({
      esperado: 50,
      actual: 50,
      diferencia: 0,
      cumple: true,
      evaluado: true,
    });
  });

  it('rechaza centros fuera del alcance del supervisor', async () => {
    const repo = crearRepo(datos, [1]);
    const useCase = new CompararRutasUseCase(repo);

    await expect(
      useCase.execute([1, 9], { idUsuario: 3, esAdmin: false }),
    ).rejects.toThrow('No estás autorizado');
  });

  it('rechaza una selección vacía', async () => {
    const useCase = new CompararRutasUseCase(crearRepo());

    await expect(
      useCase.execute([], { idUsuario: 3, esAdmin: true }),
    ).rejects.toThrow('al menos un centro');
  });
});

