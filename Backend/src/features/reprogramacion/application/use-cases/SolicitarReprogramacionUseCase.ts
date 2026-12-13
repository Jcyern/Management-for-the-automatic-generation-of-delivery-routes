import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { aReprogramacionOutput } from '../mappers/ReprogramacionMapper.js';

/**
 * Creates a reschedule request for every order of a route stop.
 *
 * The delivery driver only expresses the intent: the coordinator that created
 * the route decides later, and sets the new estimated date on approval.
 */
export class SolicitarReprogramacionUseCase {
  constructor(private readonly repo: ReprogramacionRepositoryPort) {}

  /**
   * Validates the stop ownership and stores one pending request per order.
   *
   * @param idParada Stop the driver wants to reschedule.
   * @param idRepartidor Authenticated delivery driver.
   * @returns The persisted pending requests.
   */
  async execute(idParada: number, idRepartidor: number) {
    const parada = await this.repo.buscarParadaParaReprogramar(
      idParada,
      idRepartidor,
    );

    if (!parada) {
      throw new ForbiddenException(
        'Solo puedes solicitar reprogramaciones de paradas asignadas a tus rutas.',
      );
    }

    if (parada.solicitudPendiente) {
      throw new BadRequestException(
        'Ya existe una solicitud de reprogramación pendiente para esta parada.',
      );
    }

    if (
      parada.estadoEjecucion !== null &&
      parada.estadoEjecucion !== 'Pendiente'
    ) {
      throw new BadRequestException(
        'La parada ya fue cerrada y no puede reprogramarse.',
      );
    }

    if (parada.pedidos.length === 0) {
      throw new BadRequestException('La parada no tiene pedidos asociados.');
    }

    const creadas = await this.repo.solicitarReprogramaciones({
      idCoordinador: parada.idCoordinador,
      idRepartidor,
      idParada: parada.id,
      pedidosIds: parada.pedidos,
      fechaSolicitada: new Date(),
    });

    return creadas.map(aReprogramacionOutput);
  }
}
