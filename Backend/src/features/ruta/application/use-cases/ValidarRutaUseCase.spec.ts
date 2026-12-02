import { describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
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

function crearRepo(
  overrides: Partial<RutaRepositoryPort> = {},
): RutaRepositoryPort {
  return {
    findAssignment: vi.fn(),
    findActiveAssignmentByDriver: vi.fn(),
    createAssignment: vi.fn(),
    findRutaParaValidacion: vi.fn().mockResolvedValue(ruta),
    findCentrosAutorizados: vi.fn().mockResolvedValue([10]),
    createValidation: vi.fn().mockResolvedValue({ idRuta: 1 }),
    ...overrides,
  } as RutaRepositoryPort;
}

describe('ValidarRutaUseCase', () => {
  it('registra la validación de una ruta pendiente autorizada', async () => {
    const repo = crearRepo();
    const useCase = new ValidarRutaUseCase(repo);
    const fecha = new Date('2026-12-02T10:00:00Z');

    await useCase.execute({
      idRuta: 1,
      idSupervisor: 3,
      rol: 'SUPERVISOR',
      fecha,
      observaciones: 'Revisada',
      aprobadoRechazado: true,
    });

    expect(repo.createValidation).toHaveBeenCalledWith({
      idRuta: 1,
      idSupervisor: 3,
      fecha,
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
      useCase.execute({
        idRuta: 1,
        idSupervisor: 3,
        rol: 'SUPERVISOR',
        fecha: new Date(),
        aprobadoRechazado: false,
      }),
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
      useCase.execute({
        idRuta: 1,
        idSupervisor: 3,
        rol: 'SUPERVISOR',
        fecha: new Date(),
        aprobadoRechazado: true,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza un supervisor sin acceso al centro', async () => {
    const repo = crearRepo({
      findCentrosAutorizados: vi.fn().mockResolvedValue([99]),
    });
    const useCase = new ValidarRutaUseCase(repo);

    await expect(
      useCase.execute({
        idRuta: 1,
        idSupervisor: 3,
        rol: 'SUPERVISOR',
        fecha: new Date(),
        aprobadoRechazado: true,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('lanza NotFound si la ruta no existe', async () => {
    const repo = crearRepo({
      findRutaParaValidacion: vi.fn().mockResolvedValue(null),
    });
    const useCase = new ValidarRutaUseCase(repo);

    await expect(
      useCase.execute({
        idRuta: 99,
        idSupervisor: 3,
        rol: 'SUPERVISOR',
        fecha: new Date(),
        aprobadoRechazado: true,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
