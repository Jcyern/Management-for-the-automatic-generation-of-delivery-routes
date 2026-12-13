import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PedidoGeneracion } from '../../domain/ruta.types.js';
import { GenerarRutaUseCase } from './GenerarRutaUseCase.js';

const repo = vi.hoisted(() => ({
  existeLogistico: vi.fn(),
  buscarPedidosParaGeneracion: vi.fn(),
  buscarCentroCoords: vi.fn(),
  existeReporte: vi.fn(),
  rutaPorReporte: vi.fn(),
  crearRutaConParadas: vi.fn(),
}));

const costos = vi.hoisted(() => ({
  obtenerMatriz: vi.fn(),
}));

const vehiculos = vi.hoisted(() => ({
  obtenerVehiculo: vi.fn(),
}));

const ruteo = vi.hoisted(() => ({
  optimizarRuta: vi.fn(),
  geometriaRuta: vi.fn(),
}));

const generar = new GenerarRutaUseCase(
  repo as any,
  costos as any,
  vehiculos as any,
  ruteo as any,
);

const pedido = (
  id: number,
  overrides: Record<string, unknown> = {},
): PedidoGeneracion => ({
  id,
  idZona: 1,
  idCentro: 10,
  idRuta: null,
  tipoEntrega: 'Paqueteria',
  latitud: 23.11,
  longitud: -82.31,
  ...overrides,
});

const dtoBase = {
  fechaRealizacion: '2026-11-04T10:00:00Z',
  idLogistico: 1,
  idVehiculo: 10,
  idReporte: 1,
  pedidosIds: [1, 2],
};
const centro = { id: 10, latitud: 23.1, longitud: -82.3 };

const prepararGeneracion = (pedidos: PedidoGeneracion[]) => {
  repo.existeLogistico.mockResolvedValue(true);
  repo.buscarPedidosParaGeneracion.mockResolvedValue(pedidos);
  repo.buscarCentroCoords.mockResolvedValue(centro);
  repo.existeReporte.mockResolvedValue(true);
  repo.rutaPorReporte.mockResolvedValue(null);
};

describe('GenerarRutaUseCase', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    costos.obtenerMatriz.mockResolvedValue([]);
    vehiculos.obtenerVehiculo.mockResolvedValue({
      id: 10,
      capacidad: 30,
      idFlota: 1,
    });
    ruteo.optimizarRuta.mockImplementation(async (puntos: unknown[]) => {
      const pedidos = Math.max(0, puntos.length - 1);
      return {
        orden: Array.from({ length: pedidos }, (_, indice) => indice),
        tramos: Array.from({ length: pedidos }, () => ({
          distanciaKm: 1,
          tiempoMin: 2,
        })),
        geometria: [],
        distanciaTotalKm: pedidos,
        tiempoTotalMin: pedidos * 2,
      };
    });
  });

  it('crea una ruta automáticamente si todo es válido', async () => {
    prepararGeneracion([
      pedido(1),
      pedido(2, { latitud: 23.12, longitud: -82.32 }),
    ]);
    repo.crearRutaConParadas.mockResolvedValue({
      id: 7,
      paradas: [],
      pedidos: [],
      zonasCubiertas: [],
    });

    await expect(generar.execute(dtoBase)).resolves.toEqual({
      id: 7,
      paradas: [],
      pedidos: [],
      zonasCubiertas: [],
    });

    expect(ruteo.optimizarRuta).toHaveBeenCalledWith([
      { latitud: 23.1, longitud: -82.3 },
      { latitud: 23.11, longitud: -82.31 },
      { latitud: 23.12, longitud: -82.32 },
    ]);
    expect(costos.obtenerMatriz).not.toHaveBeenCalled();
    expect(repo.crearRutaConParadas).toHaveBeenCalledWith(
      expect.objectContaining({
        idLogistico: 1,
        idReporte: 1,
        cantidadTotalPedidos: 2,
        zonasIds: [1],
        pedidosIds: [1, 2],
        paradas: expect.any(Array),
      }),
    );
    expect(
      repo.crearRutaConParadas.mock.calls[0]![0].paradas,
    ).toEqual([
      {
        pedidoId: 1,
        orden: 1,
        distanciaDesdeAnteriorKm: 1,
        tiempoEstimadoMin: 2,
      },
      {
        pedidoId: 2,
        orden: 2,
        distanciaDesdeAnteriorKm: 1,
        tiempoEstimadoMin: 2,
      },
    ]);
  });

  it('crea una ruta sin reporte y no consulta reporte', async () => {
    prepararGeneracion([pedido(1), pedido(2)]);
    repo.crearRutaConParadas.mockResolvedValue({ id: 7 });

    await expect(
      generar.execute({
        fechaRealizacion: dtoBase.fechaRealizacion,
        idLogistico: dtoBase.idLogistico,
        idVehiculo: dtoBase.idVehiculo,
        pedidosIds: dtoBase.pedidosIds,
      }),
    ).resolves.toBeDefined();

    expect(repo.existeReporte).not.toHaveBeenCalled();
    expect(repo.rutaPorReporte).not.toHaveBeenCalled();
    expect(repo.crearRutaConParadas).toHaveBeenCalledWith(
      expect.not.objectContaining({ idReporte: expect.anything() }),
    );
  });

  it('lanza error si el logístico no existe', async () => {
    repo.existeLogistico.mockResolvedValue(false);
    repo.buscarPedidosParaGeneracion.mockResolvedValue([pedido(1), pedido(2)]);

    await expect(generar.execute(dtoBase)).rejects.toThrow(
      'El logístico 1 no existe.',
    );
    expect(repo.crearRutaConParadas).not.toHaveBeenCalled();
  });

  it('lanza error si faltan pedidos', async () => {
    repo.existeLogistico.mockResolvedValue(true);
    repo.buscarPedidosParaGeneracion.mockResolvedValue([pedido(1)]);

    await expect(generar.execute(dtoBase)).rejects.toThrow(
      'Pedidos no encontrados: 2.',
    );
  });

  it('lanza error si el vehículo no existe', async () => {
    prepararGeneracion([pedido(1), pedido(2)]);
    vehiculos.obtenerVehiculo.mockResolvedValue(null);

    await expect(generar.execute(dtoBase)).rejects.toThrow(
      'El vehículo 10 no existe.',
    );
    expect(repo.crearRutaConParadas).not.toHaveBeenCalled();
  });

  it('lanza error si los pedidos superan la capacidad del vehículo', async () => {
    prepararGeneracion([pedido(1), pedido(2)]);
    vehiculos.obtenerVehiculo.mockResolvedValue({
      id: 10,
      capacidad: 1,
      idFlota: 1,
    });

    await expect(generar.execute(dtoBase)).rejects.toThrow(
      'La ruta supera la capacidad del vehículo: 2 pedidos > 1.',
    );
    expect(repo.crearRutaConParadas).not.toHaveBeenCalled();
  });

  it('permite una ruta con exactamente la capacidad del vehículo', async () => {
    prepararGeneracion([pedido(1), pedido(2)]);
    vehiculos.obtenerVehiculo.mockResolvedValue({
      id: 10,
      capacidad: 2,
      idFlota: 1,
    });
    repo.crearRutaConParadas.mockResolvedValue({ id: 7 });

    await expect(generar.execute(dtoBase)).resolves.toBeDefined();
  });

  it('aplica la capacidad sobre los pedidos únicos', async () => {
    prepararGeneracion([pedido(1), pedido(2)]);
    vehiculos.obtenerVehiculo.mockResolvedValue({
      id: 10,
      capacidad: 2,
      idFlota: 1,
    });
    repo.crearRutaConParadas.mockResolvedValue({ id: 7 });

    await expect(
      generar.execute({ ...dtoBase, pedidosIds: [1, 2, 2] }),
    ).resolves.toBeDefined();
    expect(repo.crearRutaConParadas).toHaveBeenCalledWith(
      expect.objectContaining({ pedidosIds: [1, 2] }),
    );
  });

  it('lanza error si el reporte ya está asignado a otra ruta', async () => {
    prepararGeneracion([pedido(1), pedido(2)]);
    repo.rutaPorReporte.mockResolvedValue({ id: 99 });

    await expect(generar.execute(dtoBase)).rejects.toThrow(
      'El reporte 1 ya está asignado a la ruta 99.',
    );
    expect(repo.crearRutaConParadas).not.toHaveBeenCalled();
  });

  it('lanza error si un pedido ya pertenece a otra ruta', async () => {
    prepararGeneracion([pedido(1, { idRuta: 99 }), pedido(2)]);

    await expect(generar.execute(dtoBase)).rejects.toThrow(
      'Algunos pedidos ya pertenecen a otra ruta.',
    );
  });

  it('lanza error si los pedidos son de centros distintos', async () => {
    prepararGeneracion([pedido(1), pedido(2, { idCentro: 11 })]);

    await expect(generar.execute(dtoBase)).rejects.toThrow(
      'No se pueden mezclar pedidos de diferentes centros de distribución en una misma ruta.',
    );
  });

  it('lanza error si el centro indicado no coincide', async () => {
    prepararGeneracion([pedido(1), pedido(2)]);

    await expect(
      generar.execute({ ...dtoBase, idCentro: 99 }),
    ).rejects.toThrow('El centro indicado no coincide con el centro de los pedidos.');
  });

  it('lanza error si el centro no existe', async () => {
    repo.existeLogistico.mockResolvedValue(true);
    repo.buscarPedidosParaGeneracion.mockResolvedValue([pedido(1), pedido(2)]);
    repo.buscarCentroCoords.mockResolvedValue(null);

    await expect(generar.execute(dtoBase)).rejects.toThrow(
      'El centro 10 no existe.',
    );
  });

  it('lanza error si el centro no tiene coordenadas', async () => {
    repo.existeLogistico.mockResolvedValue(true);
    repo.buscarPedidosParaGeneracion.mockResolvedValue([pedido(1), pedido(2)]);
    repo.buscarCentroCoords.mockResolvedValue({
      id: 10,
      latitud: null,
      longitud: null,
    });

    await expect(generar.execute(dtoBase)).rejects.toThrow(
      'El centro no tiene coordenadas. Actualiza su ubicación antes de generar rutas.',
    );
  });

  it('lanza error si algún pedido no tiene coordenadas', async () => {
    prepararGeneracion([
      pedido(1),
      pedido(2, { latitud: null, longitud: null }),
    ]);

    await expect(generar.execute(dtoBase)).rejects.toThrow(
      'Los pedidos sin coordenadas no pueden incluirse en la ruta: 2.',
    );
  });

  it('lanza error si el reporte no existe', async () => {
    prepararGeneracion([pedido(1), pedido(2)]);
    repo.existeReporte.mockResolvedValue(false);

    await expect(generar.execute(dtoBase)).rejects.toThrow(
      'El reporte 1 no existe.',
    );
  });

  it('usa el criterio tiempo en el planificador local cuando OSRM falla', async () => {
    prepararGeneracion([pedido(1), pedido(2)]);
    repo.crearRutaConParadas.mockResolvedValue({ id: 7 });
    ruteo.optimizarRuta.mockRejectedValue(new Error('OSRM caído'));

    await generar.execute({ ...dtoBase, criterio: 'tiempo' });

    expect(costos.obtenerMatriz).toHaveBeenCalledWith([1], 'tiempo');
  });

  it('cae al planificador local si OSRM falla', async () => {
    prepararGeneracion([pedido(1), pedido(2)]);
    repo.crearRutaConParadas.mockResolvedValue({ id: 7 });
    ruteo.optimizarRuta.mockRejectedValue(new Error('OSRM caído'));

    await generar.execute(dtoBase);

    expect(costos.obtenerMatriz).toHaveBeenCalledWith([1], 'distancia');
    expect(
      repo.crearRutaConParadas.mock.calls[0]![0].paradas,
    ).toHaveLength(2);
  });
});
