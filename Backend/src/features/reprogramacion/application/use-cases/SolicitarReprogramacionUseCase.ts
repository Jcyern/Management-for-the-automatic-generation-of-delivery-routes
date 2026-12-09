import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { Reprogramacion } from '../../domain/Reprogramacion.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { aReprogramacionOutput } from '../mappers/ReprogramacionMapper.js';

/** Creates a reschedule request for an order assigned to the driver. */
export class SolicitarReprogramacionUseCase {
  constructor(private readonly repo: ReprogramacionRepositoryPort) {}

  /**
   * Validates the order ownership and stores a pending request.
   *
   * @param idCoordinador Coordinator selected by the delivery driver.
   * @param idRepartidor Authenticated delivery driver.
   * @param idPedido Order to reschedule.
   * @returns The persisted pending request.
   */
  async execute(
    idCoordinador: number,
    idRepartidor: number,
    idPedido: number,
  ) {
    const pedido = await this.repo.buscarPedidoDeRepartidor(
      idPedido,
      idRepartidor,
    );

    if (!pedido) {
      throw new ForbiddenException(
        'Solo puedes solicitar reprogramaciones de pedidos asignados a tus rutas.',
      );
    }

    if (pedido.idCoordinador !== idCoordinador) {
      throw new BadRequestException(
        'El coordinador indicado no corresponde al pedido seleccionado.',
      );
    }

    const rep = Reprogramacion.solicitar(
      idCoordinador,
      idRepartidor,
      idPedido,
    );
    const guardada = await this.repo.guardar(rep);
    return aReprogramacionOutput(guardada);
  }
}
