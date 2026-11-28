import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GrafoService } from '../grafo/grafo.service.js';
import { RutaService } from './Ruta.service.js';
import { RUTA_REPOSITORY } from './application/ports/RutaRepositoryPort.js';

const repo = vi.hoisted(() => ({
  existeLogistico: vi.fn(),
  buscarPedidosParaGeneracion: vi.fn(),
  buscarCentroCoords: vi.fn(),
  existeReporte: vi.fn(),
  rutaPorReporte: vi.fn(),
  crearRutaConParadas: vi.fn(),
  listar: vi.fn(),
  buscarPorId: vi.fn(),
  obtenerEstadoInfo: vi.fn(),
  actualizar: vi.fn(),
  eliminar: vi.fn(),
  repartidorTieneRutaEnCurso: vi.fn(),
  crearAsignacion: vi.fn(),
  crearValidacion: vi.fn(),
  iniciarRuta: vi.fn(),
  terminarRuta: vi.fn(),
  usuarioAutorizadoEnCentro: vi.fn(),
  listarPorCentro: vi.fn(),
  listarMisRutas: vi.fn(),
}));

const grafo = vi.hoisted(() => ({
  matrizCostos: vi.fn(),
}));

describe('RutaService', () => {
  let service: RutaService;

  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RutaService,
        { provide: RUTA_REPOSITORY, useValue: repo },
        { provide: GrafoService, useValue: grafo },
      ],
    }).compile();
    service = module.get(RutaService);
  });

  describe('create', () => {
    const dtoBase = {
      fechaRealizacion: '2026-11-04T10:00:00Z',
      idLogistico: 1,
      idReporte: 1,
      pedidosIds: [1, 2],
    };

    const centro = { id: 10, latitud: 23.1, longitud: -82.3 };
    const pedido = (id: number, overrides: Record<string, unknown> = {}) => ({
      id,
      idZona: 1,
      idCentro: 10,
      idRuta: null,
      tipoEntrega: 'Paqueteria',
      latitud: 23.11,
      longitud: -82.31,
      ...overrides,
    });

    it('crea una ruta automáticamente si todo es válido', async () => {
      repo.existeLogistico.mockResolvedValue(true);
      repo.buscarPedidosParaGeneracion.mockResolvedValue([
        pedido(1),
        pedido(2, { latitud: 23.12, longitud: -82.32 }),
      ]);
      repo.buscarCentroCoords.mockResolvedValue(centro);
      repo.existeReporte.mockResolvedValue(true);
      repo.rutaPorReporte.mockResolvedValue(null);
      grafo.matrizCostos.mockResolvedValue([]);
      repo.crearRutaConParadas.mockResolvedValue({
        id: 7,
        paradas: [],
        pedidos: [],
        zonasCubiertas: [],
      });

      await expect(service.create(dtoBase)).resolves.toEqual({
        id: 7,
        paradas: [],
        pedidos: [],
        zonasCubiertas: [],
      });

      expect(grafo.matrizCostos).toHaveBeenCalledWith([1], 'distancia');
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
      expect(repo.crearRutaConParadas.mock.calls[0]![0].paradas).toHaveLength(2);
    });

    it('crea una ruta sin reporte y no consulta reporte', async () => {
      repo.existeLogistico.mockResolvedValue(true);
      repo.buscarPedidosParaGeneracion.mockResolvedValue([pedido(1), pedido(2)]);
      repo.buscarCentroCoords.mockResolvedValue(centro);
      grafo.matrizCostos.mockResolvedValue([]);
      repo.crearRutaConParadas.mockResolvedValue({ id: 7 });

      const sinReporte = {
        fechaRealizacion: dtoBase.fechaRealizacion,
        idLogistico: dtoBase.idLogistico,
        pedidosIds: dtoBase.pedidosIds,
      };

      await expect(service.create(sinReporte)).resolves.toBeDefined();
      expect(repo.existeReporte).not.toHaveBeenCalled();
      expect(repo.rutaPorReporte).not.toHaveBeenCalled();
      expect(repo.crearRutaConParadas).toHaveBeenCalledWith(
        expect.not.objectContaining({ idReporte: expect.anything() }),
      );
    });

    it('lanza error si el logístico no existe', async () => {
      repo.existeLogistico.mockResolvedValue(false);
      repo.buscarPedidosParaGeneracion.mockResolvedValue([pedido(1), pedido(2)]);

      await expect(service.create(dtoBase)).rejects.toThrow('El logístico 1 no existe.');
    });

    it('lanza error si el reporte ya está asignado a otra ruta', async () => {
      repo.existeLogistico.mockResolvedValue(true);
      repo.buscarPedidosParaGeneracion.mockResolvedValue([pedido(1), pedido(2)]);
      repo.buscarCentroCoords.mockResolvedValue(centro);
      repo.existeReporte.mockResolvedValue(true);
      repo.rutaPorReporte.mockResolvedValue({ id: 99 });

      await expect(service.create(dtoBase)).rejects.toThrow(
        'El reporte 1 ya está asignado a la ruta 99.',
      );
      expect(repo.crearRutaConParadas).not.toHaveBeenCalled();
    });

    it('lanza error si un pedido ya pertenece a otra ruta', async () => {
      repo.existeLogistico.mockResolvedValue(true);
      repo.buscarPedidosParaGeneracion.mockResolvedValue([
        pedido(1, { idRuta: 99 }),
        pedido(2),
      ]);
      repo.buscarCentroCoords.mockResolvedValue(centro);

      await expect(service.create(dtoBase)).rejects.toThrow(
        'Algunos pedidos ya pertenecen a otra ruta.',
      );
      expect(repo.crearRutaConParadas).not.toHaveBeenCalled();
    });

    it('lanza error si los pedidos son de centros distintos', async () => {
      repo.existeLogistico.mockResolvedValue(true);
      repo.buscarPedidosParaGeneracion.mockResolvedValue([
        pedido(1),
        pedido(2, { idCentro: 11 }),
      ]);

      await expect(service.create(dtoBase)).rejects.toThrow(
        'No se pueden mezclar pedidos de diferentes centros de distribución en una misma ruta.',
      );
    });

    it('lanza error si el centro no tiene coordenadas', async () => {
      repo.existeLogistico.mockResolvedValue(true);
      repo.buscarPedidosParaGeneracion.mockResolvedValue([pedido(1), pedido(2)]);
      repo.buscarCentroCoords.mockResolvedValue({ id: 10, latitud: null, longitud: null });

      await expect(service.create(dtoBase)).rejects.toThrow(
        'El centro no tiene coordenadas. Actualiza su ubicación antes de generar rutas.',
      );
    });

    it('lanza error si algún pedido no tiene coordenadas', async () => {
      repo.existeLogistico.mockResolvedValue(true);
      repo.buscarPedidosParaGeneracion.mockResolvedValue([
        pedido(1),
        pedido(2, { latitud: null, longitud: null }),
      ]);
      repo.buscarCentroCoords.mockResolvedValue(centro);

      await expect(service.create(dtoBase)).rejects.toThrow(
        'Los pedidos sin coordenadas no pueden incluirse en la ruta: 2.',
      );
    });
  });

  describe('update', () => {
    it('lanza error si el reporte a asignar no existe', async () => {
      repo.buscarPorId.mockResolvedValue({ id: 1 });
      repo.existeReporte.mockResolvedValue(false);

      await expect(service.update(1, { idReporte: 99 })).rejects.toThrow(
        'El reporte 99 no existe.',
      );
      expect(repo.actualizar).not.toHaveBeenCalled();
    });

    it('lanza error si el reporte ya está asignado a otra ruta', async () => {
      repo.buscarPorId.mockResolvedValue({ id: 1 });
      repo.existeReporte.mockResolvedValue(true);
      repo.rutaPorReporte.mockResolvedValue({ id: 99 });

      await expect(service.update(1, { idReporte: 5 })).rejects.toThrow(BadRequestException);
      expect(repo.actualizar).not.toHaveBeenCalled();
    });

    it('asigna el reporte si es válido', async () => {
      repo.buscarPorId.mockResolvedValue({ id: 1 });
      repo.existeReporte.mockResolvedValue(true);
      repo.rutaPorReporte.mockResolvedValue(null);
      repo.actualizar.mockResolvedValue({ id: 1 });

      await expect(service.update(1, { idReporte: 5 })).resolves.toBeDefined();
      expect(repo.actualizar).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ idReporte: 5 }),
      );
    });
  });

  describe('asignarRuta', () => {
    const dtoAsignar = { idRepartidor: 5, fecha: '2026-11-04T10:00:00Z' };

    it('asigna la ruta si está Pendiente y el repartidor está libre', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        asignada: null,
      });
      repo.repartidorTieneRutaEnCurso.mockResolvedValue(false);
      repo.crearAsignacion.mockResolvedValue({ idRuta: 1, idrepartidor: 5 });

      await expect(service.asignarRuta(1, dtoAsignar, 2)).resolves.toBeDefined();
      expect(repo.crearAsignacion).toHaveBeenCalled();
    });

    it('lanza error si la ruta ya fue asignada', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        asignada: { idrepartidor: 9 },
      });
      await expect(service.asignarRuta(1, dtoAsignar, 2)).rejects.toThrow(
        'Esta ruta ya fue asignada a un repartidor.',
      );
    });

    it('lanza error si el repartidor ya tiene una ruta En_Curso', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        asignada: null,
      });
      repo.repartidorTieneRutaEnCurso.mockResolvedValue(true);

      await expect(service.asignarRuta(1, dtoAsignar, 2)).rejects.toThrow(
        'El repartidor ya tiene una ruta en curso.',
      );
    });
  });

  describe('validarRuta', () => {
    const dtoValidar = { fecha: '2026-11-04T10:00:00Z', aprobadoRechazado: true };

    it('registra la validación sin cambiar el estado de la ruta', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        validada: null,
      });
      repo.crearValidacion.mockResolvedValue({ idRuta: 1, aprobadoRechazado: true });

      await expect(service.validarRuta(1, dtoValidar, 3)).resolves.toBeDefined();
      expect(repo.crearValidacion).toHaveBeenCalled();
      expect(repo.actualizar).not.toHaveBeenCalled();
    });

    it('lanza error si la ruta ya fue validada', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        validada: { aprobadoRechazado: true },
      });
      await expect(service.validarRuta(1, dtoValidar, 3)).rejects.toThrow(
        'Esta ruta ya fue validada.',
      );
    });
  });

  describe('iniciarRuta y terminarRuta', () => {
    it('inicia la ruta: crea el registro Realizar y cambia a En_Curso', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        validada: { aprobadoRechazado: true },
        asignada: { idrepartidor: 5 },
      });
      repo.iniciarRuta.mockResolvedValue({ id: 1, estado: 'En_Curso' });

      await expect(service.iniciarRuta(1, { idVehiculo: 10 }, 5)).resolves.toBeDefined();

      expect(repo.iniciarRuta).toHaveBeenCalledWith({
        idRuta: 1,
        idRepartidor: 5,
        idVehiculo: 10,
      });
    });

    it('no inicia la ruta si no fue aprobada', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        validada: { aprobadoRechazado: false },
        asignada: { idrepartidor: 5 },
      });

      await expect(service.iniciarRuta(1, { idVehiculo: 10 }, 5)).rejects.toThrow(
        'No se puede iniciar una ruta que no ha sido aprobada.',
      );
    });

    it('no inicia la ruta si el repartidor no es el asignado', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        validada: { aprobadoRechazado: true },
        asignada: { idrepartidor: 4 },
      });

      await expect(service.iniciarRuta(1, { idVehiculo: 10 }, 5)).rejects.toThrow(
        'Esta ruta no está asignada a ti.',
      );
    });

    it('termina la ruta si está En_Curso', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'En_Curso',
        realizada: { idRepartidor: 5 },
      });
      repo.terminarRuta.mockResolvedValue({ id: 1, estado: 'Terminada' });

      await expect(service.terminarRuta(1, 5)).resolves.toBeDefined();
      expect(repo.terminarRuta).toHaveBeenCalledWith(1);
    });
  });

  describe('remove', () => {
    it('no elimina una ruta con pedidos o paradas asociadas', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        pedidosCount: 1,
        paradasCount: 0,
        asignada: null,
        validada: null,
      });
      await expect(service.remove(1)).rejects.toThrow(BadRequestException);
    });

    it('no elimina una ruta que ya fue asignada o validada', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        pedidosCount: 0,
        paradasCount: 0,
        asignada: { idrepartidor: 1 },
        validada: null,
      });
      await expect(service.remove(1)).rejects.toThrow(BadRequestException);
    });

    it('elimina la ruta si no tiene dependencias', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        pedidosCount: 0,
        paradasCount: 0,
        asignada: null,
        validada: null,
      });
      repo.eliminar.mockResolvedValue(undefined);

      await expect(service.remove(1)).resolves.toEqual({ id: 1 });
      expect(repo.eliminar).toHaveBeenCalledWith(1);
    });
  });

  describe('findByCentro', () => {
    it('lanza error si el usuario no está autorizado en el centro', async () => {
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(false);

      await expect(service.findByCentro(1, 99)).rejects.toThrow(ForbiddenException);

      expect(repo.listarPorCentro).not.toHaveBeenCalled();
    });

    it('devuelve las rutas y marca si fueron creadas por otro coordinador', async () => {
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(true);

      const rutasSimuladas = [
        { id: 100, idLogistico: 5, estado: 'Pendiente' },
        { id: 101, idLogistico: 8, estado: 'Pendiente' },
      ];
      repo.listarPorCentro.mockResolvedValue(rutasSimuladas);

      const resultado = await service.findByCentro(1, 5);

      expect(resultado).toHaveLength(2);

      expect(resultado[0]!.creadoPorOtroCoordinador).toBe(false);
      expect(resultado[1]!.creadoPorOtroCoordinador).toBe(true);
    });
  });
});
