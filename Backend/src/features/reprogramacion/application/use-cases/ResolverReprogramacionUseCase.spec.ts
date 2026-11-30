import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { Mocked } from 'vitest';
import { ResolverReprogramacionUseCase } from './ResolverReprogramacionUseCase.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { Reprogramacion } from '../../domain/Reprogramacion.js';
import { RecursoNoEncontrado, ReglaDeNegocioViolada } from '../../../../shared/domain/DomainError.js';

describe('ResolverReprogramacionUseCase', () => {
  let useCase: ResolverReprogramacionUseCase;
  let mockRepo: Mocked<ReprogramacionRepositoryPort>;

  beforeEach(() => {
    mockRepo = { buscarPorId: vi.fn(), guardar: vi.fn() } as unknown as Mocked<ReprogramacionRepositoryPort>;
    useCase = new ResolverReprogramacionUseCase(mockRepo);
  });

  it('resuelve una solicitud pendiente correctamente', async () => {
    const pendiente = Reprogramacion.rehidratar({
      id: 1, idCoordinador: 2, idRepartidor: 3, idPedido: 4,
      fechaSolicitada: new Date(), fechaResultado: null, resultado: null
    });
    mockRepo.buscarPorId.mockResolvedValue(pendiente);
    mockRepo.guardar.mockResolvedValue(pendiente.resolver(true));

    const res = await useCase.execute(1, true);

    expect(mockRepo.guardar).toHaveBeenCalledOnce();
    expect(res.resultado).toBe(true);
    expect(res.fechaResultado).toBeInstanceOf(Date);
  });

  it('lanza error si la solicitud no existe', async () => {
    mockRepo.buscarPorId.mockResolvedValue(null);
    await expect(useCase.execute(99, true)).rejects.toThrow(RecursoNoEncontrado);
  });

  it('lanza error si la solicitud ya fue resuelta antes', async () => {
    const yaResuelta = Reprogramacion.rehidratar({
      id: 1, idCoordinador: 2, idRepartidor: 3, idPedido: 4,
      fechaSolicitada: new Date(), fechaResultado: new Date(), resultado: true
    });
    mockRepo.buscarPorId.mockResolvedValue(yaResuelta);

    await expect(useCase.execute(1, false)).rejects.toThrow(ReglaDeNegocioViolada);
    expect(mockRepo.guardar).not.toHaveBeenCalled();
  });
});