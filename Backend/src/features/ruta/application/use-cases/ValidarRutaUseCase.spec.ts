import { describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import type {
  RutaParaValidacion,
  RutaRepositoryPort,
} from '../ports/RutaRepositoryPort.js';
import { ValidarRutaUseCase } from './ValidarRutaUseCase.js';

const ruta: RutaParaValidacion = {
  id: 1,
  estado: 'Pendiente',
  validada: null,
  pedidos: [{ idCentro: 10 }],
  zonasCubiertas: [{ centros: [{ id: 10 }] }],
};

const dtoValidar = {
  fecha: '2026-12-02T10:00:00Z',
  observaciones: 'Revisada',
  aprobadoRechazado: true,
};

function crearRepo(
  overrides: Partial<RutaRepositoryPort> = {},
): RutaRepositoryPort {
  return {
    findRutaParaValidacion: vi.fn().mockResolvedValue(ruta),
    findCentrosAutorizados: vi.fn().mockResolvedValue([10]),
    crearValidacion: vi.fn().mockResolvedValue({ idRuta: 1 }),
    ...overrides,
  } as unknown as RutaRepositoryPort;
}

describe('ValidarRutaUseCase', () => {
  it('registra la validación de una ruta pendiente autorizada', async () => {
    const repo = crearRepo();
    const useCase = new ValidarRutaUseCase(repo);

    await useCase.execute(1, dtoValidar, 3, RolEfectivo.SUPERVISOR);

    expect(repo.crearValidacion).toHaveBeenCalledWith({
      idRuta: 1,
      idSupervisor: 3,
      fecha: new Date(dtoValidar.fecha),
      observaciones: 'Revisada',
      aprobadoRechazado: true,
    });
  });

  it('rechaza una ruta ya validada', async () => {
    const repo = crearRepo({
      findRutaParaValidacion: vi.fn().mockResolvedValue({
        ...ruta,
        validada: { idSupervisor: 3, aprobadoRechazado: true },
      }),
    });
    const useCase = new ValidarRutaUseCase(repo);

    await expect(
      useCase.execute(1, dtoValidar, 3, RolEfectivo.SUPERVISOR),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza una ruta que no está pendiente', async () => {
    const repo = crearRepo({
      findRutaParaValidacion: vi.fn().mockResolvedValue({
        ...ruta,
        estado: 'En_Curso',
      }),
    });
    const useCase = new ValidarRutaUseCase(repo);

    await expect(
      useCase.execute(1, dtoValidar, 3, RolEfectivo.SUPERVISOR),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza un supervisor sin acceso al centro', async () => {
    const repo = crearRepo({
      findCentrosAutorizados: vi.fn().mockResolvedValue([99]),
    });
    const useCase = new ValidarRutaUseCase(repo);

    await expect(
      useCase.execute(1, dtoValidar, 3, RolEfectivo.SUPERVISOR),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repo.crearValidacion).not.toHaveBeenCalled();
  });

  it('permite al administrador validar sin consultar centros', async () => {
    const repo = crearRepo();
    const useCase = new ValidarRutaUseCase(repo);

    await useCase.execute(1, dtoValidar, 3, RolEfectivo.ADMINISTRADOR);

    expect(repo.findCentrosAutorizados).not.toHaveBeenCalled();
    expect(repo.crearValidacion).toHaveBeenCalledOnce();
  });

  it('lanza NotFound si la ruta no existe', async () => {
    const repo = crearRepo({
      findRutaParaValidacion: vi.fn().mockResolvedValue(null),
    });
    const useCase = new ValidarRutaUseCase(repo);

    await expect(
      useCase.execute(99, dtoValidar, 3, RolEfectivo.SUPERVISOR),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
