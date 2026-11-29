import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { Mocked } from 'vitest';
import { SolicitarReprogramacionUseCase } from './SolicitarReprogramacionUseCase.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { Reprogramacion } from '../../domain/Reprogramacion.js';

describe('SolicitarReprogramacionUseCase', () => {
  let useCase: SolicitarReprogramacionUseCase;
  let mockRepo: Mocked<ReprogramacionRepositoryPort>;

  beforeEach(() => {
    mockRepo = { guardar: vi.fn() } as unknown as Mocked<ReprogramacionRepositoryPort>;
    useCase = new SolicitarReprogramacionUseCase(mockRepo);
  });

  it('crea la solicitud en estado pendiente y la guarda', async () => {
    const repGuardada = Reprogramacion.rehidratar({
      id: 1, idCoordinador: 2, idRepartidor: 3, idPedido: 4,
      fechaSolicitada: new Date(), fechaResultado: null, resultado: null
    });
    mockRepo.guardar.mockResolvedValue(repGuardada);

    const res = await useCase.execute(2, 3, 4);

    expect(mockRepo.guardar).toHaveBeenCalledOnce();
    expect(res.id).toBe(1);
    expect(res.resultado).toBeNull();
  });
});