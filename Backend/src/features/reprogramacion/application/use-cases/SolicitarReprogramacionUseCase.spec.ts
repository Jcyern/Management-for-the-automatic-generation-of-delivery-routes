import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mocked } from 'vitest';
import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { SolicitarReprogramacionUseCase } from './SolicitarReprogramacionUseCase.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { Reprogramacion } from '../../domain/Reprogramacion.js';

describe('SolicitarReprogramacionUseCase', () => {
  let useCase: SolicitarReprogramacionUseCase;
  let mockRepo: Mocked<ReprogramacionRepositoryPort>;
  let guardar: ReturnType<typeof vi.fn>;
  let buscarPedidoDeRepartidor: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    guardar = vi.fn();
    buscarPedidoDeRepartidor = vi.fn();
    mockRepo = {
      guardar,
      buscarPedidoDeRepartidor,
    } as unknown as Mocked<ReprogramacionRepositoryPort>;
    useCase = new SolicitarReprogramacionUseCase(mockRepo);
  });

  it('crea la solicitud en estado pendiente y la guarda', async () => {
    const repGuardada = Reprogramacion.rehidratar({
      id: 1,
      idCoordinador: 2,
      idRepartidor: 3,
      idPedido: 4,
      fechaSolicitada: new Date(),
      fechaResultado: null,
      resultado: null,
    });
    buscarPedidoDeRepartidor.mockResolvedValue({
      id: 4,
      idCoordinador: 2,
    });
    guardar.mockResolvedValue(repGuardada);

    const res = await useCase.execute(2, 3, 4);

    expect(buscarPedidoDeRepartidor).toHaveBeenCalledWith(4, 3);
    expect(guardar).toHaveBeenCalledOnce();
    expect(res.id).toBe(1);
    expect(res.resultado).toBeNull();
  });

  it('rechaza pedidos que no pertenecen a una ruta del repartidor', async () => {
    buscarPedidoDeRepartidor.mockResolvedValue(null);

    await expect(useCase.execute(2, 3, 4)).rejects.toThrow(
      ForbiddenException,
    );
    expect(guardar).not.toHaveBeenCalled();
  });

  it('rechaza un coordinador distinto al dueño del pedido', async () => {
    buscarPedidoDeRepartidor.mockResolvedValue({
      id: 4,
      idCoordinador: 9,
    });

    await expect(useCase.execute(2, 3, 4)).rejects.toThrow(
      BadRequestException,
    );
    expect(guardar).not.toHaveBeenCalled();
  });
});
