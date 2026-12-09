import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mocked } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { ResolverReprogramacionUseCase } from './ResolverReprogramacionUseCase.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { Reprogramacion } from '../../domain/Reprogramacion.js';
import {
  RecursoNoEncontrado,
  ReglaDeNegocioViolada,
} from '../../../../shared/domain/DomainError.js';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';

describe('ResolverReprogramacionUseCase', () => {
  let useCase: ResolverReprogramacionUseCase;
  let mockRepo: Mocked<ReprogramacionRepositoryPort>;
  let buscarPorId: ReturnType<typeof vi.fn>;
  let guardar: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    buscarPorId = vi.fn();
    guardar = vi.fn();
    mockRepo = {
      buscarPorId,
      guardar,
    } as unknown as Mocked<ReprogramacionRepositoryPort>;
    useCase = new ResolverReprogramacionUseCase(mockRepo);
  });

  it('resuelve una solicitud pendiente correctamente', async () => {
    const pendiente = Reprogramacion.rehidratar({
      id: 1,
      idCoordinador: 2,
      idRepartidor: 3,
      idPedido: 4,
      fechaSolicitada: new Date(),
      fechaResultado: null,
      resultado: null,
    });
    buscarPorId.mockResolvedValue(pendiente);
    guardar.mockResolvedValue(pendiente.resolver(true));

    const res = await useCase.execute(
      1,
      true,
      2,
      RolEfectivo.LOGISTICO,
    );

    expect(guardar).toHaveBeenCalledOnce();
    expect(res.resultado).toBe(true);
    expect(res.fechaResultado).toBeInstanceOf(Date);
  });

  it('lanza error si la solicitud no existe', async () => {
    buscarPorId.mockResolvedValue(null);
    await expect(
      useCase.execute(99, true, 2, RolEfectivo.LOGISTICO),
    ).rejects.toThrow(RecursoNoEncontrado);
  });

  it('lanza error si la solicitud ya fue resuelta antes', async () => {
    const yaResuelta = Reprogramacion.rehidratar({
      id: 1,
      idCoordinador: 2,
      idRepartidor: 3,
      idPedido: 4,
      fechaSolicitada: new Date(),
      fechaResultado: new Date(),
      resultado: true,
    });
    buscarPorId.mockResolvedValue(yaResuelta);

    await expect(
      useCase.execute(1, false, 2, RolEfectivo.LOGISTICO),
    ).rejects.toThrow(ReglaDeNegocioViolada);
    expect(guardar).not.toHaveBeenCalled();
  });

  it('impide que un logístico resuelva solicitudes de otro', async () => {
    const pendiente = Reprogramacion.rehidratar({
      id: 1,
      idCoordinador: 2,
      idRepartidor: 3,
      idPedido: 4,
      fechaSolicitada: new Date(),
      fechaResultado: null,
      resultado: null,
    });
    buscarPorId.mockResolvedValue(pendiente);

    await expect(
      useCase.execute(1, true, 9, RolEfectivo.LOGISTICO),
    ).rejects.toThrow(ForbiddenException);
    expect(guardar).not.toHaveBeenCalled();
  });

  it('permite que un administrador resuelva cualquier solicitud', async () => {
    const pendiente = Reprogramacion.rehidratar({
      id: 1,
      idCoordinador: 2,
      idRepartidor: 3,
      idPedido: 4,
      fechaSolicitada: new Date(),
      fechaResultado: null,
      resultado: null,
    });
    buscarPorId.mockResolvedValue(pendiente);
    guardar.mockResolvedValue(pendiente.resolver(false));

    const res = await useCase.execute(
      1,
      false,
      9,
      RolEfectivo.ADMINISTRADOR,
    );

    expect(res.resultado).toBe(false);
  });
});
