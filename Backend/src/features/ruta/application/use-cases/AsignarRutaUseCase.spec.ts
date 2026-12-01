import { ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AsignarRutaUseCase,
  DRIVER_HAS_ACTIVE_ROUTE_MESSAGE,
  ROUTE_ALREADY_ASSIGNED_MESSAGE,
  ROUTE_ASSIGNED_TO_OTHER_DRIVER_MESSAGE,
} from './AsignarRutaUseCase.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

const repo = vi.hoisted(() => ({
  findAssignment: vi.fn(),
  findActiveAssignmentByDriver: vi.fn(),
  createAssignment: vi.fn(),
}));

const input = {
  idRuta: 1,
  idRepartidor: 5,
  idCoordinador: 2,
  fecha: new Date('2026-11-04T10:00:00Z'),
  idRepartidorAsignado: null,
};

describe('AsignarRutaUseCase', () => {
  let useCase: AsignarRutaUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    repo.findAssignment.mockResolvedValue(null);
    repo.findActiveAssignmentByDriver.mockResolvedValue(null);
    repo.createAssignment.mockResolvedValue({
      idRuta: 1,
      idcoordinador: 2,
      idrepartidor: 5,
      fecha: input.fecha,
    });
    useCase = new AsignarRutaUseCase(repo as unknown as RutaRepositoryPort);
  });

  it('rechaza una asignación duplicada de la misma ruta y repartidor', async () => {
    repo.findAssignment.mockResolvedValue({
      idRuta: 1,
      idcoordinador: 2,
      idrepartidor: 5,
      fecha: input.fecha,
    });

    const ejecucion = useCase.execute(input);

    await expect(ejecucion).rejects.toBeInstanceOf(ConflictException);
    await expect(ejecucion).rejects.toThrow(ROUTE_ALREADY_ASSIGNED_MESSAGE);
    expect(repo.findAssignment).toHaveBeenCalledWith(1, 5);
    expect(repo.createAssignment).not.toHaveBeenCalled();
  });

  it('rechaza asignar una ruta que ya pertenece a otro repartidor', async () => {
    const ejecucion = useCase.execute({
      ...input,
      idRepartidorAsignado: 9,
    });

    await expect(ejecucion).rejects.toBeInstanceOf(ConflictException);
    await expect(ejecucion).rejects.toThrow(
      ROUTE_ASSIGNED_TO_OTHER_DRIVER_MESSAGE,
    );
    expect(repo.createAssignment).not.toHaveBeenCalled();
  });

  it('rechaza al repartidor que ya tiene una ruta activa', async () => {
    repo.findActiveAssignmentByDriver.mockResolvedValue({
      idRuta: 99,
      idcoordinador: 2,
      idrepartidor: 5,
      fecha: input.fecha,
    });

    const ejecucion = useCase.execute(input);

    await expect(ejecucion).rejects.toBeInstanceOf(ConflictException);
    await expect(ejecucion).rejects.toThrow(DRIVER_HAS_ACTIVE_ROUTE_MESSAGE);
    expect(repo.findActiveAssignmentByDriver).toHaveBeenCalledWith(5);
    expect(repo.createAssignment).not.toHaveBeenCalled();
  });

  it('crea la asignación cuando la ruta y el repartidor están disponibles', async () => {
    await expect(useCase.execute(input)).resolves.toMatchObject({
      idRuta: 1,
      idrepartidor: 5,
    });

    expect(repo.createAssignment).toHaveBeenCalledWith({
      idRuta: 1,
      idcoordinador: 2,
      idrepartidor: 5,
      fecha: input.fecha,
    });
  });
});
