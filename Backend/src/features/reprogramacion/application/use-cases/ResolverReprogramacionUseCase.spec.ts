import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mocked } from 'vitest';
import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { ResolverReprogramacionUseCase } from './ResolverReprogramacionUseCase.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { Reprogramacion } from '../../domain/Reprogramacion.js';
import {
  RecursoNoEncontrado,
  ReglaDeNegocioViolada,
} from '../../../../shared/domain/DomainError.js';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';

const fechaFutura = new Date(Date.now() + 24 * 60 * 60 * 1000);

function buildReprogramacion(
  overrides: Partial<Parameters<typeof Reprogramacion.rehidratar>[0]> = {},
): Reprogramacion {
  return Reprogramacion.rehidratar({
    id: 1,
    idCoordinador: 2,
    idRepartidor: 3,
    idPedido: 4,
    idParada: 10,
    fechaSolicitada: new Date(),
    fechaResultado: null,
    fechaReprogramada: null,
    resultado: null,
    ...overrides,
  });
}

describe('ResolverReprogramacionUseCase', () => {
  let useCase: ResolverReprogramacionUseCase;
  let mockRepo: Mocked<ReprogramacionRepositoryPort>;
  let buscarPorId: ReturnType<typeof vi.fn>;
  let resolverPorParada: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    buscarPorId = vi.fn();
    resolverPorParada = vi.fn();
    mockRepo = {
      buscarPorId,
      resolverPorParada,
    } as unknown as Mocked<ReprogramacionRepositoryPort>;
    useCase = new ResolverReprogramacionUseCase(mockRepo);
  });

  it('aprueba la solicitud con la fecha nueva', async () => {
    const pendiente = buildReprogramacion();
    buscarPorId.mockResolvedValue(pendiente);
    resolverPorParada.mockResolvedValue(
      pendiente.resolver(true, fechaFutura),
    );

    const res = await useCase.execute(
      1,
      true,
      2,
      RolEfectivo.LOGISTICO,
      fechaFutura.toISOString(),
    );

    expect(resolverPorParada).toHaveBeenCalledOnce();
    expect(res.resultado).toBe(true);
    expect(res.fechaResultado).toBeInstanceOf(Date);
    expect(res.fechaReprogramada).toEqual(fechaFutura);
  });

  it('exige la fecha nueva para aprobar', async () => {
    buscarPorId.mockResolvedValue(buildReprogramacion());

    await expect(
      useCase.execute(1, true, 2, RolEfectivo.LOGISTICO),
    ).rejects.toThrow(BadRequestException);
    expect(resolverPorParada).not.toHaveBeenCalled();
  });

  it('rechaza una fecha pasada', async () => {
    buscarPorId.mockResolvedValue(buildReprogramacion());
    const ayer = new Date(Date.now() - 24 * 60 * 60 * 1000);

    await expect(
      useCase.execute(1, true, 2, RolEfectivo.LOGISTICO, ayer.toISOString()),
    ).rejects.toThrow(BadRequestException);
    expect(resolverPorParada).not.toHaveBeenCalled();
  });

  it('rechaza una fecha inválida', async () => {
    buscarPorId.mockResolvedValue(buildReprogramacion());

    await expect(
      useCase.execute(1, true, 2, RolEfectivo.LOGISTICO, 'no-es-fecha'),
    ).rejects.toThrow(BadRequestException);
    expect(resolverPorParada).not.toHaveBeenCalled();
  });

  it('lanza error si la solicitud no existe', async () => {
    buscarPorId.mockResolvedValue(null);
    await expect(
      useCase.execute(99, true, 2, RolEfectivo.LOGISTICO, fechaFutura.toISOString()),
    ).rejects.toThrow(RecursoNoEncontrado);
  });

  it('lanza error si la solicitud ya fue resuelta antes', async () => {
    buscarPorId.mockResolvedValue(
      buildReprogramacion({ resultado: true, fechaResultado: new Date() }),
    );

    await expect(
      useCase.execute(1, false, 2, RolEfectivo.LOGISTICO),
    ).rejects.toThrow(ReglaDeNegocioViolada);
    expect(resolverPorParada).not.toHaveBeenCalled();
  });

  it('impide que un logístico resuelva solicitudes de otro', async () => {
    buscarPorId.mockResolvedValue(buildReprogramacion());

    await expect(
      useCase.execute(1, true, 9, RolEfectivo.LOGISTICO, fechaFutura.toISOString()),
    ).rejects.toThrow(ForbiddenException);
    expect(resolverPorParada).not.toHaveBeenCalled();
  });

  it('permite que un administrador rechace sin fecha', async () => {
    const pendiente = buildReprogramacion();
    buscarPorId.mockResolvedValue(pendiente);
    resolverPorParada.mockResolvedValue(pendiente.resolver(false));

    const res = await useCase.execute(
      1,
      false,
      9,
      RolEfectivo.ADMINISTRADOR,
    );

    expect(res.resultado).toBe(false);
    expect(res.fechaReprogramada).toBeNull();
  });
});
