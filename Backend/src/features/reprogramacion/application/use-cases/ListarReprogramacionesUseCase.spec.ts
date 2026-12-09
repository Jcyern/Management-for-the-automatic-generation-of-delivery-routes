import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mocked } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { ListarReprogramacionesUseCase } from './ListarReprogramacionesUseCase.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';

describe('ListarReprogramacionesUseCase', () => {
  let useCase: ListarReprogramacionesUseCase;
  let mockRepo: Mocked<ReprogramacionRepositoryPort>;
  let listar: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    listar = vi.fn();
    mockRepo = {
      listar,
    } as unknown as Mocked<ReprogramacionRepositoryPort>;
    useCase = new ListarReprogramacionesUseCase(mockRepo);
  });

  it('limita las solicitudes del repartidor a las propias', async () => {
    listar.mockResolvedValue([]);

    await useCase.execute(3, RolEfectivo.REPARTIDOR);

    expect(listar).toHaveBeenCalledWith({ idRepartidor: 3 });
  });

  it('limita las solicitudes del logístico a las que le corresponden', async () => {
    listar.mockResolvedValue([]);

    await useCase.execute(2, RolEfectivo.LOGISTICO);

    expect(listar).toHaveBeenCalledWith({ idCoordinador: 2 });
  });

  it('permite al administrador consultar todas las solicitudes', async () => {
    listar.mockResolvedValue([]);

    await useCase.execute(9, RolEfectivo.ADMINISTRADOR);

    expect(listar).toHaveBeenCalledWith({});
  });

  it('rechaza roles sin acceso al listado', async () => {
    await expect(
      useCase.execute(1, RolEfectivo.SUPERVISOR),
    ).rejects.toThrow(ForbiddenException);
    expect(listar).not.toHaveBeenCalled();
  });
});
