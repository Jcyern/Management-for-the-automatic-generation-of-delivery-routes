import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import { PREFIJO_SOLICITUD_CAMBIO_RUTA } from '../../domain/ruta.types.js';
import type {
  RutaParaValidacion,
  RutaRepositoryPort,
} from '../ports/RutaRepositoryPort.js';
import { SolicitarCambioRutaUseCase } from './SolicitarCambioRutaUseCase.js';

const ruta: RutaParaValidacion = {
  id: 1,
  estado: 'Pendiente',
  validada: null,
  pedidos: [{ idCentro: 10 }],
  zonasCubiertas: [{ centros: [{ id: 10 }] }],
};

const solicitudBase = {
  cambiarProporcion: true,
  cambiarCantidad: false,
  cambiarZonas: true,
  proporcionSugerida: 75,
  zonasSugeridasIds: [2, 3],
  observaciones: 'Equilibrar la carga por zona',
};

function crearRepo(
  overrides: Partial<RutaRepositoryPort> = {},
): RutaRepositoryPort {
  return {
    findRutaParaValidacion: vi.fn().mockResolvedValue(ruta),
    findCentrosAutorizados: vi.fn().mockResolvedValue([10]),
    zonasExisten: vi.fn().mockResolvedValue(true),
    guardarSolicitudCambioRuta: vi.fn().mockResolvedValue({ idRuta: 1 }),
    ...overrides,
  } as unknown as RutaRepositoryPort;
}

function leerPayload(observaciones: string) {
  return JSON.parse(
    observaciones.slice(PREFIJO_SOLICITUD_CAMBIO_RUTA.length),
  ) as Record<string, unknown>;
}

describe('SolicitarCambioRutaUseCase', () => {
  it('serializa los criterios seleccionados y descarta los no solicitados', async () => {
    const repo = crearRepo();
    const useCase = new SolicitarCambioRutaUseCase(repo);

    await useCase.execute(
      1,
      { ...solicitudBase, cambiarCantidad: true },
      3,
      RolEfectivo.SUPERVISOR,
    );

    const llamada = vi.mocked(repo.guardarSolicitudCambioRuta).mock
      .calls[0]![0];
    expect(llamada).toEqual(
      expect.objectContaining({
        idRuta: 1,
        idSupervisor: 3,
        fecha: expect.any(Date),
      }),
    );
    expect(leerPayload(llamada.observaciones)).toEqual({
      cambiarProporcion: true,
      cambiarCantidad: true,
      cambiarZonas: true,
      proporcionSugerida: 75,
      cantidadSugerida: null,
      zonasSugeridasIds: [2, 3],
      observaciones: 'Equilibrar la carga por zona',
    });
  });

  it('exige al menos un criterio seleccionado', async () => {
    const useCase = new SolicitarCambioRutaUseCase(crearRepo());

    await expect(
      useCase.execute(
        1,
        {
          cambiarProporcion: false,
          cambiarCantidad: false,
          cambiarZonas: false,
        },
        3,
        RolEfectivo.SUPERVISOR,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza proporciones fuera de rango', async () => {
    const useCase = new SolicitarCambioRutaUseCase(crearRepo());

    await expect(
      useCase.execute(
        1,
        { ...solicitudBase, proporcionSugerida: 101 },
        3,
        RolEfectivo.SUPERVISOR,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza rutas que no están pendientes', async () => {
    const useCase = new SolicitarCambioRutaUseCase(
      crearRepo({
        findRutaParaValidacion: vi
          .fn()
          .mockResolvedValue({ ...ruta, estado: 'En_Curso' }),
      }),
    );

    await expect(
      useCase.execute(1, solicitudBase, 3, RolEfectivo.SUPERVISOR),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('no permite solicitar ajuste sobre una ruta ya aprobada', async () => {
    const useCase = new SolicitarCambioRutaUseCase(
      crearRepo({
        findRutaParaValidacion: vi.fn().mockResolvedValue({
          ...ruta,
          validada: { idSupervisor: 3, aprobadoRechazado: true },
        }),
      }),
    );

    await expect(
      useCase.execute(1, solicitudBase, 3, RolEfectivo.SUPERVISOR),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('no permite sobrescribir la validación de otro supervisor', async () => {
    const useCase = new SolicitarCambioRutaUseCase(
      crearRepo({
        findRutaParaValidacion: vi.fn().mockResolvedValue({
          ...ruta,
          validada: { idSupervisor: 99, aprobadoRechazado: false },
        }),
      }),
    );

    await expect(
      useCase.execute(1, solicitudBase, 3, RolEfectivo.SUPERVISOR),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rechaza zonas sugeridas que no existen', async () => {
    const useCase = new SolicitarCambioRutaUseCase(
      crearRepo({ zonasExisten: vi.fn().mockResolvedValue(false) }),
    );

    await expect(
      useCase.execute(1, solicitudBase, 3, RolEfectivo.SUPERVISOR),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza un supervisor sin acceso al centro de la ruta', async () => {
    const useCase = new SolicitarCambioRutaUseCase(
      crearRepo({ findCentrosAutorizados: vi.fn().mockResolvedValue([99]) }),
    );

    await expect(
      useCase.execute(1, solicitudBase, 3, RolEfectivo.SUPERVISOR),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('lanza NotFound si la ruta no existe', async () => {
    const useCase = new SolicitarCambioRutaUseCase(
      crearRepo({ findRutaParaValidacion: vi.fn().mockResolvedValue(null) }),
    );

    await expect(
      useCase.execute(99, solicitudBase, 3, RolEfectivo.SUPERVISOR),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
