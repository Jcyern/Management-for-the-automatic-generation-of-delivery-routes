import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PedidoGeneracion } from '../../domain/ruta.types.js';
import { ActualizarRutaUseCase } from './ActualizarRutaUseCase.js';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';

const repo = vi.hoisted(() => ({
  obtenerEstadoInfo: vi.fn(),
  buscarPedidosParaGeneracion: vi.fn(),
  actualizar: vi.fn(),
  existeReporte: vi.fn(),
  rutaPorReporte: vi.fn(),
}));

const actualizar = new ActualizarRutaUseCase(repo as any);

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

// Info base para una ruta normal (pendiente, sin validar)
const infoBasePendiente = {
  id: 1,
  estado: 'Pendiente',
  idLogistico: 1,
  idVehiculo: 10,
  asignada: null,
  validada: null,
  realizada: null,
  pedidosCount: 2,
  paradasCount: 2,
  paradasPendientes: 2,
};

// Info base para ruta RECHAZADA (permitido para LOGISTICO creador)
const infoBaseRechazada = {
  ...infoBasePendiente,
  validada: { idSupervisor: 2, aprobadoRechazado: false },
};

// Info base para ruta VALIDADA APROBADA (permitido para SUPERVISOR que validó)
const infoBaseAprobada = {
  ...infoBasePendiente,
  validada: { idSupervisor: 1, aprobadoRechazado: true },
};

// Info base para ADMIN (idLogistico diferente)
const infoBaseAdmin = {
  ...infoBasePendiente,
  idLogistico: 99,
};

const prepararActualizacion = (pedidos: PedidoGeneracion[], infoOverrides: Record<string, unknown> = {}) => {
  repo.obtenerEstadoInfo.mockResolvedValue({ ...infoBasePendiente, ...infoOverrides });
  repo.buscarPedidosParaGeneracion.mockResolvedValue(pedidos);
};

const prepararActualizacionRechazada = (pedidos: PedidoGeneracion[]) => {
  repo.obtenerEstadoInfo.mockResolvedValue(infoBaseRechazada);
  repo.buscarPedidosParaGeneracion.mockResolvedValue(pedidos);
};

const prepararActualizacionAprobada = (pedidos: PedidoGeneracion[]) => {
  repo.obtenerEstadoInfo.mockResolvedValue(infoBaseAprobada);
  repo.buscarPedidosParaGeneracion.mockResolvedValue(pedidos);
};

const prepararActualizacionAdmin = (pedidos: PedidoGeneracion[]) => {
  repo.obtenerEstadoInfo.mockResolvedValue(infoBaseAdmin);
  repo.buscarPedidosParaGeneracion.mockResolvedValue(pedidos);
};

describe('ActualizarRutaUseCase', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    repo.actualizar.mockResolvedValue({ id: 1 });
    repo.existeReporte.mockResolvedValue(true);
    repo.rutaPorReporte.mockResolvedValue(null);
  });

  describe('Autorización', () => {
    it('lanza error si el logístico no es el creador de la ruta', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({ ...infoBasePendiente, idLogistico: 99 });

      await expect(actualizar.execute(1, {}, 1, RolEfectivo.LOGISTICO)).rejects.toThrow(ForbiddenException);
    });

    it('permite admin actualizar cualquier ruta', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(infoBaseAdmin);
      repo.actualizar.mockResolvedValue({ id: 1 });

      await actualizar.execute(1, { fechaRealizacion: '2026-11-05T10:00:00Z' }, 1, RolEfectivo.ADMINISTRADOR);

      expect(repo.actualizar).toHaveBeenCalled();
    });

    it('permite supervisor que validó (aprobada) actualizar', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(infoBaseAprobada);
      repo.actualizar.mockResolvedValue({ id: 1 });

      await actualizar.execute(1, { fechaRealizacion: '2026-11-05T10:00:00Z' }, 1, RolEfectivo.SUPERVISOR);

      expect(repo.actualizar).toHaveBeenCalled();
    });

    it('no permite supervisor que NO validó actualizar', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue({ ...infoBasePendiente, validada: { idSupervisor: 99, aprobadoRechazado: true } });

      await expect(actualizar.execute(1, {}, 1, RolEfectivo.SUPERVISOR)).rejects.toThrow(ForbiddenException);
    });

    it('permite coordinador (LOGISTICO) de ruta RECHAZADA actualizar', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(infoBaseRechazada);
      repo.actualizar.mockResolvedValue({ id: 1 });

      await actualizar.execute(1, { fechaRealizacion: '2026-11-05T10:00:00Z' }, 1, RolEfectivo.LOGISTICO);

      expect(repo.actualizar).toHaveBeenCalled();
    });
  });

  describe('Validación de centros al actualizar pedidosIds', () => {
    it('lanza error si se intentan mezclar pedidos de diferentes centros (admin)', async () => {
      prepararActualizacionAdmin([
        pedido(1, { idCentro: 10 }),
        pedido(2, { idCentro: 11 }), // Centro diferente
      ]);

      await expect(
        actualizar.execute(1, { pedidosIds: [1, 2] }, 1, RolEfectivo.ADMINISTRADOR),
      ).rejects.toThrow(
        'No se pueden mezclar pedidos de diferentes centros de distribución en una misma ruta.',
      );
      expect(repo.actualizar).not.toHaveBeenCalled();
    });

    it('lanza error si se intentan mezclar pedidos de diferentes centros (supervisor aprobada)', async () => {
      prepararActualizacionAprobada([
        pedido(1, { idCentro: 10 }),
        pedido(2, { idCentro: 11 }), // Centro diferente
      ]);

      await expect(
        actualizar.execute(1, { pedidosIds: [1, 2] }, 1, RolEfectivo.SUPERVISOR),
      ).rejects.toThrow(
        'No se pueden mezclar pedidos de diferentes centros de distribución en una misma ruta.',
      );
      expect(repo.actualizar).not.toHaveBeenCalled();
    });

    it('lanza error si se intentan mezclar pedidos de 3 centros diferentes (logístico ruta rechazada)', async () => {
      prepararActualizacionRechazada([
        pedido(1, { idCentro: 10 }),
        pedido(2, { idCentro: 11 }),
        pedido(3, { idCentro: 12 }),
      ]);

      await expect(
        actualizar.execute(1, { pedidosIds: [1, 2, 3] }, 1, RolEfectivo.LOGISTICO),
      ).rejects.toThrow(
        'No se pueden mezclar pedidos de diferentes centros de distribución en una misma ruta.',
      );
      expect(repo.actualizar).not.toHaveBeenCalled();
    });

    it('permite actualizar pedidos si todos son del mismo centro (admin)', async () => {
      prepararActualizacionAdmin([
        pedido(1, { idCentro: 10 }),
        pedido(2, { idCentro: 10 }),
      ]);
      repo.actualizar.mockResolvedValue({ id: 1 });

      await actualizar.execute(1, { pedidosIds: [1, 2] }, 1, RolEfectivo.ADMINISTRADOR);

      expect(repo.actualizar).toHaveBeenCalledWith(1, expect.objectContaining({
        pedidosIds: [1, 2],
      }));
    });

    it('permite actualizar pedidos si todos son del mismo centro (logístico ruta rechazada)', async () => {
      prepararActualizacionRechazada([
        pedido(1, { idCentro: 10 }),
        pedido(2, { idCentro: 10 }),
      ]);
      repo.actualizar.mockResolvedValue({ id: 1 });

      await actualizar.execute(1, { pedidosIds: [1, 2] }, 1, RolEfectivo.LOGISTICO);

      expect(repo.actualizar).toHaveBeenCalledWith(1, expect.objectContaining({
        pedidosIds: [1, 2],
      }));
    });

    it('lanza error si alguno de los pedidos no existe (admin)', async () => {
      prepararActualizacionAdmin([
        pedido(1, { idCentro: 10 }),
        // Pedido 2 no se devuelve, simulando que no existe
      ]);

      await expect(
        actualizar.execute(1, { pedidosIds: [1, 2] }, 1, RolEfectivo.ADMINISTRADOR),
      ).rejects.toThrow('Pedidos no encontrados: 2.');
      expect(repo.actualizar).not.toHaveBeenCalled();
    });
  });

  describe('Validación de reporte', () => {
    it('lanza error si el reporte no existe (admin)', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(infoBaseAdmin);
      repo.existeReporte.mockResolvedValue(false);

      await expect(
        actualizar.execute(1, { idReporte: 999 }, 1, RolEfectivo.ADMINISTRADOR),
      ).rejects.toThrow('El reporte 999 no existe.');
    });

    it('lanza error si el reporte ya está asignado a otra ruta (admin)', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(infoBaseAdmin);
      repo.rutaPorReporte.mockResolvedValue({ id: 5 });

      await expect(
        actualizar.execute(1, { idReporte: 1 }, 1, RolEfectivo.ADMINISTRADOR),
      ).rejects.toThrow('El reporte 1 ya está asignado a la ruta 5.');
    });
  });

  describe('Otros campos (sin validación de centros)', () => {
    it('permite actualizar zonasIds sin validar centros (admin)', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(infoBaseAdmin);
      repo.actualizar.mockResolvedValue({ id: 1 });

      await actualizar.execute(1, { zonasIds: [1, 2] }, 1, RolEfectivo.ADMINISTRADOR);

      expect(repo.actualizar).toHaveBeenCalledWith(1, expect.objectContaining({
        zonasIds: [1, 2],
      }));
    });

    it('permite actualizar fechaRealizacion (admin)', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(infoBaseAdmin);
      repo.actualizar.mockResolvedValue({ id: 1, fechaRealizacion: new Date('2026-11-05T10:00:00Z') });

      const result = await actualizar.execute(1, { fechaRealizacion: '2026-11-05T10:00:00Z' }, 1, RolEfectivo.ADMINISTRADOR);

      expect(result.fechaRealizacion).toEqual(new Date('2026-11-05T10:00:00Z'));
    });

    it('lanza error si la ruta no existe', async () => {
      repo.obtenerEstadoInfo.mockResolvedValue(null);

      await expect(actualizar.execute(999, {}, 1, RolEfectivo.LOGISTICO)).rejects.toThrow(NotFoundException);
    });
  });
});