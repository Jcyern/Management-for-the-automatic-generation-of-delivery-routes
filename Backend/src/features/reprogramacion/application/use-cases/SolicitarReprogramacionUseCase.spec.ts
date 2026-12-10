import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mocked } from 'vitest';
import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { SolicitarReprogramacionUseCase } from './SolicitarReprogramacionUseCase.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { Reprogramacion } from '../../domain/Reprogramacion.js';

function buildReprogramacion(id: number, idPedido: number): Reprogramacion {
  return Reprogramacion.rehidratar({
    id,
    idCoordinador: 2,
    idRepartidor: 3,
    idPedido,
    idParada: 10,
    fechaSolicitada: new Date(),
    fechaResultado: null,
    fechaReprogramada: null,
    resultado: null,
  });
}

describe('SolicitarReprogramacionUseCase', () => {
  let useCase: SolicitarReprogramacionUseCase;
  let mockRepo: Mocked<ReprogramacionRepositoryPort>;
  let buscarParadaParaReprogramar: ReturnType<typeof vi.fn>;
  let solicitarReprogramaciones: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    buscarParadaParaReprogramar = vi.fn();
    solicitarReprogramaciones = vi.fn();
    mockRepo = {
      buscarParadaParaReprogramar,
      solicitarReprogramaciones,
    } as unknown as Mocked<ReprogramacionRepositoryPort>;
    useCase = new SolicitarReprogramacionUseCase(mockRepo);
  });

  it('crea una solicitud por cada pedido de la parada', async () => {
    buscarParadaParaReprogramar.mockResolvedValue({
      id: 10,
      estadoEjecucion: 'Pendiente',
      idRuta: 7,
      idCoordinador: 2,
      pedidos: [4, 5],
      solicitudPendiente: false,
    });
    solicitarReprogramaciones.mockResolvedValue([
      buildReprogramacion(1, 4),
      buildReprogramacion(2, 5),
    ]);

    const res = await useCase.execute(10, 3);

    expect(buscarParadaParaReprogramar).toHaveBeenCalledWith(10, 3);
    expect(solicitarReprogramaciones).toHaveBeenCalledWith({
      idCoordinador: 2,
      idRepartidor: 3,
      idParada: 10,
      pedidosIds: [4, 5],
      fechaSolicitada: expect.any(Date),
    });
    expect(res).toHaveLength(2);
    expect(res[0]?.idParada).toBe(10);
    expect(res[0]?.resultado).toBeNull();
  });

  it('rechaza paradas que no pertenecen a una ruta del repartidor', async () => {
    buscarParadaParaReprogramar.mockResolvedValue(null);

    await expect(useCase.execute(10, 3)).rejects.toThrow(ForbiddenException);
    expect(solicitarReprogramaciones).not.toHaveBeenCalled();
  });

  it('rechaza la parada si ya tiene una solicitud pendiente', async () => {
    buscarParadaParaReprogramar.mockResolvedValue({
      id: 10,
      estadoEjecucion: 'Reprogramacion_Solicitada',
      idRuta: 7,
      idCoordinador: 2,
      pedidos: [4],
      solicitudPendiente: true,
    });

    await expect(useCase.execute(10, 3)).rejects.toThrow(BadRequestException);
    expect(solicitarReprogramaciones).not.toHaveBeenCalled();
  });

  it('rechaza la parada si ya fue cerrada', async () => {
    buscarParadaParaReprogramar.mockResolvedValue({
      id: 10,
      estadoEjecucion: 'Visitada',
      idRuta: 7,
      idCoordinador: 2,
      pedidos: [4],
      solicitudPendiente: false,
    });

    await expect(useCase.execute(10, 3)).rejects.toThrow(BadRequestException);
    expect(solicitarReprogramaciones).not.toHaveBeenCalled();
  });

  it('rechaza la parada si no tiene pedidos', async () => {
    buscarParadaParaReprogramar.mockResolvedValue({
      id: 10,
      estadoEjecucion: null,
      idRuta: 7,
      idCoordinador: 2,
      pedidos: [],
      solicitudPendiente: false,
    });

    await expect(useCase.execute(10, 3)).rejects.toThrow(BadRequestException);
    expect(solicitarReprogramaciones).not.toHaveBeenCalled();
  });
});
