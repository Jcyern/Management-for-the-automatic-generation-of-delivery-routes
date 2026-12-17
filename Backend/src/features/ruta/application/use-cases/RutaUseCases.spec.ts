import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import { ActualizarRutaUseCase } from './ActualizarRutaUseCase.js';
import {
  AsignarRutaUseCase,
  DRIVER_HAS_ACTIVE_ROUTE_MESSAGE,
  ROUTE_ALREADY_ASSIGNED_MESSAGE,
  ROUTE_ASSIGNED_TO_OTHER_DRIVER_MESSAGE,
  VEHICLE_NOT_IN_DRIVER_FLEET_MESSAGE,
} from './AsignarRutaUseCase.js';
import { EliminarRutaUseCase } from './EliminarRutaUseCase.js';
import { IniciarRutaUseCase } from './IniciarRutaUseCase.js';
import { ListarMisRutasUseCase } from './ListarMisRutasUseCase.js';
import { ListarRutasPorCentroUseCase } from './ListarRutasPorCentroUseCase.js';
import { ListarRutasUseCase } from './ListarRutasUseCase.js';
import { ObtenerRutaUseCase } from './ObtenerRutaUseCase.js';
import { TerminarRutaUseCase } from './TerminarRutaUseCase.js';
import { ValidarRutaUseCase } from './ValidarRutaUseCase.js';

const repo = vi.hoisted(() => ({
  buscarPorId: vi.fn(),
  obtenerEstadoInfo: vi.fn(),
  actualizar: vi.fn(),
  eliminar: vi.fn(),
  existeReporte: vi.fn(),
  rutaPorReporte: vi.fn(),
  repartidorTieneRutaActiva: vi.fn(),
  crearAsignacion: vi.fn(),
  crearValidacion: vi.fn(),
  findRutaParaValidacion: vi.fn(),
  findCentrosAutorizados: vi.fn(),
  iniciarRuta: vi.fn(),
  terminarRuta: vi.fn(),
  listar: vi.fn(),
  usuarioAutorizadoEnCentro: vi.fn(),
  listarPorCentro: vi.fn(),
  listarMisRutas: vi.fn(),
  obtenerCentroDeRuta: vi.fn(),
}));

const vehiculos = vi.hoisted(() => ({
  obtenerVehiculo: vi.fn(),
  obtenerIdFlotaRepartidor: vi.fn(),
}));

const listar = new ListarRutasUseCase(repo as any);
const obtener = new ObtenerRutaUseCase(repo as any);
const actualizar = new ActualizarRutaUseCase(repo as any);
const eliminar = new EliminarRutaUseCase(repo as any);
const listarPorCentro = new ListarRutasPorCentroUseCase(repo as any);
const listarMisRutasUseCase = new ListarMisRutasUseCase(repo as any);
const asignar = new AsignarRutaUseCase(repo as any, vehiculos as any);
const validar = new ValidarRutaUseCase(repo as any);
const iniciar = new IniciarRutaUseCase(repo as any, vehiculos as any);
const terminar = new TerminarRutaUseCase(repo as any);

describe('Casos de uso de Ruta', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    repo.findCentrosAutorizados.mockResolvedValue([1]);
    vehiculos.obtenerVehiculo.mockResolvedValue({
      id: 10,
      capacidad: 30,
      idFlota: 1,
    });
    vehiculos.obtenerIdFlotaRepartidor.mockResolvedValue(1);
  });

  describe('ListarRutasUseCase y ObtenerRutaUseCase', () => {
    it('delega el listado en el repositorio', async () => {
      repo.listar.mockResolvedValue([{ id: 1 }]);

      await expect(listar.execute()).resolves.toEqual([{ id: 1 }]);
      expect(repo.listar).toHaveBeenCalledOnce();
    });

    it('devuelve la ruta cuando existe', async () => {
      repo.buscarPorId.mockResolvedValue({ id: 1 });

      await expect(obtener.execute(1)).resolves.toEqual({ id: 1 });
    });

    it('lanza NotFoundException si la ruta no existe', async () => {
      repo.buscarPorId.mockResolvedValue(null);

      await expect(obtener.execute(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('ActualizarRutaUseCase', () => {
    const infoPendiente = {
      id: 1,
      estado: 'Pendiente' as const,
      idLogistico: 2,
      asignada: null,
      validada: null,
      realizada: null,
      pedidosCount: 0,
      paradasCount: 0,
    };
    const admin = { userId: 1, rol: RolEfectivo.ADMINISTRADOR };

    it('lanza NotFoundException si la ruta no existe', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(null);

      await expect(
        actualizar.execute(1, { idReporte: 5 }, admin.userId, admin.rol),
      ).rejects.toThrow(NotFoundException);
      expect(repo.actualizar).not.toHaveBeenCalled();
    });

    it('lanza error si el reporte a asignar no existe', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(infoPendiente);
      repo.existeReporte.mockResolvedValue(false);

      await expect(
        actualizar.execute(1, { idReporte: 99 }, admin.userId, admin.rol),
      ).rejects.toThrow('El reporte 99 no existe.');
    });

    it('lanza error si el reporte ya está asignado a otra ruta', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(infoPendiente);
      repo.existeReporte.mockResolvedValue(true);
      repo.rutaPorReporte.mockResolvedValue({ id: 99 });

      await expect(
        actualizar.execute(1, { idReporte: 5 }, admin.userId, admin.rol),
      ).rejects.toThrow(BadRequestException);
    });

    it('asigna el reporte si es válido', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(infoPendiente);
      repo.existeReporte.mockResolvedValue(true);
      repo.rutaPorReporte.mockResolvedValue(null);
      repo.actualizar.mockResolvedValue({ id: 1 });

      await expect(
        actualizar.execute(1, { idReporte: 5 }, admin.userId, admin.rol),
      ).resolves.toBeDefined();
      expect(repo.actualizar).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ idReporte: 5 }),
      );
    });

    it('actualiza campos sin consultar reporte cuando no se envía', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(infoPendiente);
      repo.actualizar.mockResolvedValue({ id: 1, cantidadTotalPedidos: 3 });

      await actualizar.execute(
        1,
        { cantidadTotalPedidos: 3, zonasIds: [2] },
        admin.userId,
        admin.rol,
      );

      expect(repo.existeReporte).not.toHaveBeenCalled();
      expect(repo.actualizar).toHaveBeenCalledWith(1, {
        cantidadTotalPedidos: 3,
        zonasIds: [2],
      });
    });

    it('permite al coordinador creador modificar una ruta rechazada y reinicia la validación', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...infoPendiente,
        idLogistico: 5,
        validada: { idSupervisor: 3, aprobadoRechazado: false },
      });
      repo.actualizar.mockResolvedValue({ id: 1 });

      await expect(
        actualizar.execute(
          1,
          { fechaRealizacion: '2026-12-04T10:00:00Z' },
          5,
          RolEfectivo.LOGISTICO,
        ),
      ).resolves.toBeDefined();

      expect(repo.actualizar).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ reiniciarValidacion: true }),
      );
    });

    it('no permite al coordinador creador modificar una ruta que aún no fue rechazada', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...infoPendiente,
        idLogistico: 5,
      });

      await expect(
        actualizar.execute(
          1,
          { fechaRealizacion: '2026-12-04T10:00:00Z' },
          5,
          RolEfectivo.LOGISTICO,
        ),
      ).rejects.toThrow(ForbiddenException);
      expect(repo.actualizar).not.toHaveBeenCalled();
    });
  });

  describe('AsignarRutaUseCase', () => {
    const dtoAsignar = { idRepartidor: 5, fecha: '2026-11-04T10:00:00Z' };

    it('lanza NotFoundException si la ruta no existe', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(null);

      await expect(asignar.execute(1, dtoAsignar, 2)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('lanza error si la ruta no está Pendiente', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'En_Curso',
        asignada: null,
      });
      repo.obtenerCentroDeRuta.mockResolvedValue(1);
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(true);

      await expect(asignar.execute(1, dtoAsignar, 2)).rejects.toThrow(
        'Solo se pueden asignar rutas en estado Pendiente.',
      );
    });

    it('lanza error si la ruta fue rechazada', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        asignada: null,
        validada: { idSupervisor: 3, aprobadoRechazado: false },
      });
      repo.obtenerCentroDeRuta.mockResolvedValue(1);
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(true);

      await expect(asignar.execute(1, dtoAsignar, 2)).rejects.toThrow(
        'No se puede asignar una ruta rechazada.',
      );
      expect(repo.crearAsignacion).not.toHaveBeenCalled();
    });

    it('asigna la ruta si está Pendiente y el repartidor está libre', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        asignada: null,
        idVehiculo: 10,
      });
      repo.obtenerCentroDeRuta.mockResolvedValue(1);
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(true);
      repo.repartidorTieneRutaActiva.mockResolvedValue(false);
      repo.crearAsignacion.mockResolvedValue({ idRuta: 1, idrepartidor: 5 });

      await expect(asignar.execute(1, dtoAsignar, 2)).resolves.toBeDefined();
      expect(repo.crearAsignacion).toHaveBeenCalledWith({
        idRuta: 1,
        idCoordinador: 2,
        idRepartidor: 5,
        fecha: new Date(dtoAsignar.fecha),
      });
    });

    it('asigna la ruta sin vehículo programado sin consultar flotas', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        asignada: null,
        idVehiculo: null,
      });
      repo.obtenerCentroDeRuta.mockResolvedValue(1);
      repo.repartidorTieneRutaActiva.mockResolvedValue(false);
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(true);
      repo.crearAsignacion.mockResolvedValue({ idRuta: 1, idrepartidor: 5 });

      await expect(asignar.execute(1, dtoAsignar, 2)).resolves.toBeDefined();
      expect(vehiculos.obtenerVehiculo).not.toHaveBeenCalled();
      expect(vehiculos.obtenerIdFlotaRepartidor).not.toHaveBeenCalled();
    });

    it('rechaza asignar una ruta cuyo vehículo es de otra flota', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        asignada: null,
        idVehiculo: 10,
      });
      repo.obtenerCentroDeRuta.mockResolvedValue(1);
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(true);
      vehiculos.obtenerVehiculo.mockResolvedValue({
        id: 10,
        capacidad: 30,
        idFlota: 2,
      });
      vehiculos.obtenerIdFlotaRepartidor.mockResolvedValue(1);

      const ejecucion = asignar.execute(1, dtoAsignar, 2);

      await expect(ejecucion).rejects.toThrow(
        VEHICLE_NOT_IN_DRIVER_FLEET_MESSAGE,
      );
      expect(repo.crearAsignacion).not.toHaveBeenCalled();
    });

    it('rechaza asignar si el repartidor no existe', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        asignada: null,
        idVehiculo: 10,
      });
      repo.obtenerCentroDeRuta.mockResolvedValue(1);
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(true);
      vehiculos.obtenerIdFlotaRepartidor.mockResolvedValue(null);

      await expect(asignar.execute(1, dtoAsignar, 2)).rejects.toThrow(
        'El repartidor 5 no existe.',
      );
      expect(repo.crearAsignacion).not.toHaveBeenCalled();
    });

    it('rechaza asignar si el vehículo programado no existe', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        asignada: null,
        idVehiculo: 10,
      });
      repo.obtenerCentroDeRuta.mockResolvedValue(1);
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(true);
      vehiculos.obtenerVehiculo.mockResolvedValue(null);

      await expect(asignar.execute(1, dtoAsignar, 2)).rejects.toThrow(
        'El vehículo 10 no existe.',
      );
      expect(repo.crearAsignacion).not.toHaveBeenCalled();
    });

    it('lanza conflicto si la ruta ya está asignada al mismo repartidor', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        asignada: { idrepartidor: 5 },
      });
      repo.obtenerCentroDeRuta.mockResolvedValue(1);
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(true);

      const ejecucion = asignar.execute(1, dtoAsignar, 2);

      await expect(ejecucion).rejects.toBeInstanceOf(ConflictException);
      await expect(ejecucion).rejects.toThrow(ROUTE_ALREADY_ASSIGNED_MESSAGE);
      expect(repo.crearAsignacion).not.toHaveBeenCalled();
    });

    it('lanza conflicto si la ruta ya pertenece a otro repartidor', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        asignada: { idrepartidor: 9 },
      });
      repo.obtenerCentroDeRuta.mockResolvedValue(1);
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(true);

      const ejecucion = asignar.execute(1, dtoAsignar, 2);

      await expect(ejecucion).rejects.toBeInstanceOf(ConflictException);
      await expect(ejecucion).rejects.toThrow(
        ROUTE_ASSIGNED_TO_OTHER_DRIVER_MESSAGE,
      );
      expect(repo.crearAsignacion).not.toHaveBeenCalled();
    });

    it('lanza conflicto si el repartidor ya tiene una ruta activa', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        asignada: null,
      });
      repo.obtenerCentroDeRuta.mockResolvedValue(1);
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(true);
      repo.repartidorTieneRutaActiva.mockResolvedValue(true);

      const ejecucion = asignar.execute(1, dtoAsignar, 2);

      await expect(ejecucion).rejects.toBeInstanceOf(ConflictException);
      await expect(ejecucion).rejects.toThrow(DRIVER_HAS_ACTIVE_ROUTE_MESSAGE);
      expect(repo.crearAsignacion).not.toHaveBeenCalled();
    });
  });

  describe('ValidarRutaUseCase', () => {
    const dtoValidar = {
      fecha: '2026-11-04T10:00:00Z',
      aprobadoRechazado: true,
    };
    const rutaPendiente = {
      id: 1,
      estado: 'Pendiente' as const,
      validada: null,
      pedidos: [{ idCentro: 1 }],
      zonasCubiertas: [{ centros: [{ id: 1 }] }],
    };

    it('lanza NotFoundException si la ruta no existe', async () => {
      repo.findRutaParaValidacion.mockResolvedValue(null);

      await expect(
        validar.execute(1, dtoValidar, 3, RolEfectivo.SUPERVISOR),
      ).rejects.toThrow(NotFoundException);
    });

    it('lanza error si la ruta no está Pendiente', async () => {
      repo.findRutaParaValidacion.mockResolvedValue({
        ...rutaPendiente,
        estado: 'En_Curso',
      });

      await expect(
        validar.execute(1, dtoValidar, 3, RolEfectivo.SUPERVISOR),
      ).rejects.toThrow('Solo se pueden validar rutas en estado Pendiente.');
    });

    it('registra la validación sin cambiar el estado de la ruta', async () => {
      repo.findRutaParaValidacion.mockResolvedValue(rutaPendiente);
      repo.crearValidacion.mockResolvedValue({ idRuta: 1 });

      await expect(
        validar.execute(1, dtoValidar, 3, RolEfectivo.SUPERVISOR),
      ).resolves.toBeDefined();
      expect(repo.crearValidacion).toHaveBeenCalledWith({
        idRuta: 1,
        idSupervisor: 3,
        fecha: new Date(dtoValidar.fecha),
        observaciones: null,
        aprobadoRechazado: true,
      });
      expect(repo.actualizar).not.toHaveBeenCalled();
    });

    it('lanza error si la ruta ya fue validada', async () => {
      repo.findRutaParaValidacion.mockResolvedValue({
        ...rutaPendiente,
        validada: { idSupervisor: 3, aprobadoRechazado: true },
      });

      await expect(
        validar.execute(1, dtoValidar, 3, RolEfectivo.SUPERVISOR),
      ).rejects.toThrow('Esta ruta ya fue validada.');
    });
  });

  describe('IniciarRutaUseCase y TerminarRutaUseCase', () => {
    const rutaLista = {
      id: 1,
      estado: 'Pendiente' as const,
      idVehiculo: 10,
      validada: { idSupervisor: 3, aprobadoRechazado: true },
      asignada: { idrepartidor: 5 },
      pedidosCount: 30,
    };

    it('inicia la ruta con el vehículo guardado y cambia a En_Curso', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(rutaLista);
      repo.iniciarRuta.mockResolvedValue({ id: 1, estado: 'En_Curso' });

      await expect(iniciar.execute(1, 5)).resolves.toBeDefined();

      expect(repo.iniciarRuta).toHaveBeenCalledWith({
        idRuta: 1,
        idRepartidor: 5,
        idVehiculo: 10,
      });
    });

    it('no inicia la ruta si no está Pendiente', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...rutaLista,
        estado: 'En_Curso',
      });

      await expect(iniciar.execute(1, 5)).rejects.toThrow(
        'La ruta no está en estado Pendiente.',
      );
    });

    it('no inicia la ruta si no fue aprobada', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...rutaLista,
        validada: { idSupervisor: 3, aprobadoRechazado: false },
      });

      await expect(iniciar.execute(1, 5)).rejects.toThrow(
        'No se puede iniciar una ruta que no ha sido aprobada.',
      );
    });

    it('no inicia la ruta si el repartidor no es el asignado', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...rutaLista,
        asignada: { idrepartidor: 4 },
      });

      await expect(iniciar.execute(1, 5)).rejects.toThrow(
        'Esta ruta no está asignada a ti.',
      );
    });

    it('no inicia la ruta si no tiene vehículo programado', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...rutaLista,
        idVehiculo: null,
      });

      await expect(iniciar.execute(1, 5)).rejects.toThrow(
        'La ruta no tiene vehículo asignado. Vuelve a generarla para asignar uno.',
      );
      expect(repo.iniciarRuta).not.toHaveBeenCalled();
    });

    it('no inicia la ruta si el vehículo no existe', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(rutaLista);
      vehiculos.obtenerVehiculo.mockResolvedValue(null);

      await expect(iniciar.execute(1, 5)).rejects.toThrow(
        'El vehículo 10 no existe.',
      );
      expect(repo.iniciarRuta).not.toHaveBeenCalled();
    });

    it('no inicia la ruta con un vehículo de otra flota', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(rutaLista);
      vehiculos.obtenerVehiculo.mockResolvedValue({
        id: 10,
        capacidad: 30,
        idFlota: 2,
      });

      await expect(iniciar.execute(1, 5)).rejects.toThrow(
        'El vehículo asignado a la ruta no pertenece a la flota del repartidor.',
      );
      expect(repo.iniciarRuta).not.toHaveBeenCalled();
    });

    it('no inicia la ruta si supera la capacidad del vehículo', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...rutaLista,
        pedidosCount: 31,
      });

      await expect(iniciar.execute(1, 5)).rejects.toThrow(
        'La ruta supera la capacidad del vehículo: 31 pedidos > 30.',
      );
      expect(repo.iniciarRuta).not.toHaveBeenCalled();
    });

    it('termina la ruta si está En_Curso', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'En_Curso',
        realizada: { idRepartidor: 5 },
      });
      repo.terminarRuta.mockResolvedValue({ id: 1, estado: 'Terminada' });

      await expect(terminar.execute(1, 5)).resolves.toBeDefined();
      expect(repo.terminarRuta).toHaveBeenCalledWith(1);
    });

    it('no termina la ruta si no está En_Curso', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'Pendiente',
        realizada: { idRepartidor: 5 },
      });

      await expect(terminar.execute(1, 5)).rejects.toThrow(
        'La ruta no está En_Curso.',
      );
    });

    it('no termina la ruta si el repartidor no es el que la realiza', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'En_Curso',
        realizada: { idRepartidor: 4 },
      });

      await expect(terminar.execute(1, 5)).rejects.toThrow(
        'No eres el repartidor de esta ruta.',
      );
    });

    it('no termina la ruta si quedan paradas sin registrar', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        id: 1,
        estado: 'En_Curso',
        realizada: { idRepartidor: 5 },
        paradasPendientes: 2,
      });

      await expect(terminar.execute(1, 5)).rejects.toThrow(
        'Registra todas las paradas antes de terminar la ruta.',
      );
      expect(repo.terminarRuta).not.toHaveBeenCalled();
    });

    it('lanza NotFoundException si la ruta a terminar no existe', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(null);

      await expect(terminar.execute(1, 5)).rejects.toThrow(NotFoundException);
    });
  });

  describe('EliminarRutaUseCase', () => {
    const infoBase = {
      id: 1,
      estado: 'Pendiente' as const,
      idLogistico: 1,
      pedidosCount: 0,
      paradasCount: 0,
      asignada: null,
      validada: null,
      realizada: null,
    };

    it('lanza NotFoundException si la ruta no existe', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(null);

      await expect(
        eliminar.execute(1, 9, RolEfectivo.ADMINISTRADOR),
      ).rejects.toThrow(NotFoundException);
    });

    it('elimina una ruta Pendiente con pedidos o paradas asociadas', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...infoBase,
        pedidosCount: 1,
      });

      await expect(
        eliminar.execute(1, 9, RolEfectivo.ADMINISTRADOR),
      ).resolves.toEqual({ id: 1 });
      expect(repo.eliminar).toHaveBeenCalledWith(1);
    });

    it('permite al administrador eliminar una ruta Pendiente ya asignada o validada', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...infoBase,
        asignada: { idrepartidor: 1 },
      });

      await expect(
        eliminar.execute(1, 9, RolEfectivo.ADMINISTRADOR),
      ).resolves.toEqual({ id: 1 });
      expect(repo.eliminar).toHaveBeenCalledWith(1);
    });

    it('no elimina una ruta En_Curso', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...infoBase,
        estado: 'En_Curso',
      });

      await expect(
        eliminar.execute(1, 9, RolEfectivo.ADMINISTRADOR),
      ).rejects.toThrow(BadRequestException);
      expect(repo.eliminar).not.toHaveBeenCalled();
    });

    it('no elimina una ruta Terminada', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...infoBase,
        estado: 'Terminada',
      });

      await expect(
        eliminar.execute(1, 9, RolEfectivo.ADMINISTRADOR),
      ).rejects.toThrow(BadRequestException);
      expect(repo.eliminar).not.toHaveBeenCalled();
    });

    it('elimina la ruta y devuelve { id }', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(infoBase);

      await expect(
        eliminar.execute(1, 9, RolEfectivo.ADMINISTRADOR),
      ).resolves.toEqual({ id: 1 });
      expect(repo.eliminar).toHaveBeenCalledWith(1);
    });

    it('permite al coordinador creador eliminar una ruta rechazada', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...infoBase,
        idLogistico: 5,
        validada: { idSupervisor: 3, aprobadoRechazado: false },
      });

      await expect(
        eliminar.execute(1, 5, RolEfectivo.LOGISTICO),
      ).resolves.toEqual({ id: 1 });
      expect(repo.eliminar).toHaveBeenCalledWith(1);
    });

    it('rechaza al coordinador que no creó la ruta rechazada', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...infoBase,
        idLogistico: 8,
        validada: { idSupervisor: 3, aprobadoRechazado: false },
      });

      await expect(
        eliminar.execute(1, 5, RolEfectivo.LOGISTICO),
      ).rejects.toThrow(ForbiddenException);
      expect(repo.eliminar).not.toHaveBeenCalled();
    });

    it('permite al supervisor que validó la ruta eliminarla', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...infoBase,
        validada: { idSupervisor: 3, aprobadoRechazado: true },
      });

      await expect(
        eliminar.execute(1, 3, RolEfectivo.SUPERVISOR),
      ).resolves.toEqual({ id: 1 });
    });

    it('rechaza a un supervisor que no validó la ruta', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({
        ...infoBase,
        validada: { idSupervisor: 3, aprobadoRechazado: true },
      });

      await expect(
        eliminar.execute(1, 4, RolEfectivo.SUPERVISOR),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('ListarRutasPorCentroUseCase y ListarMisRutasUseCase', () => {
    it('lanza ForbiddenException si el usuario no está autorizado', async () => {
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(false);

      await expect(listarPorCentro.execute(1, 99)).rejects.toThrow(
        ForbiddenException,
      );
      expect(repo.listarPorCentro).not.toHaveBeenCalled();
    });

    it('marca las rutas creadas por otro coordinador', async () => {
      repo.usuarioAutorizadoEnCentro.mockResolvedValue(true);
      repo.listarPorCentro.mockResolvedValue([
        { id: 100, idLogistico: 5, estado: 'Pendiente' },
        { id: 101, idLogistico: 8, estado: 'Pendiente' },
      ]);

      const resultado = await listarPorCentro.execute(1, 5);

      expect(repo.listarPorCentro).toHaveBeenCalledWith(1);
      expect(resultado[0]!.creadoPorOtroCoordinador).toBe(false);
      expect(resultado[1]!.creadoPorOtroCoordinador).toBe(true);
    });

    it('delega listarMisRutas en el repositorio', async () => {
      repo.listarMisRutas.mockResolvedValue([{ id: 1 }]);

      await expect(listarMisRutasUseCase.execute(5)).resolves.toEqual([
        { id: 1 },
      ]);
      expect(repo.listarMisRutas).toHaveBeenCalledWith(5);
    });
  });
});
