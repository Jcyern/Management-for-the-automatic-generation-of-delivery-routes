import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { RegistrarEntregaInput } from '../dto/RutaDtos.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';
import type {
  EstadoParada,
  RutaDetalleReadModel,
} from '../../domain/ruta.types.js';

/**
 * Registers the result of a route stop on behalf of the assigned driver.
 *
 * The operation is idempotent for the same result and rejects conflicting
 * updates so a stop cannot move from delivered to failed by accident.
 */
export class RegistrarEntregaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  /**
   * Persists the stop and order state atomically.
   *
   * @param idRuta Route that owns the stop.
   * @param idParada Stop being closed.
   * @param input Delivery result, optional date and observation.
   * @param idRepartidor Authenticated driver.
   * @returns The updated route with its stops and orders.
   */
  async execute(
    idRuta: number,
    idParada: number,
    input: RegistrarEntregaInput,
    idRepartidor: number,
  ): Promise<RutaDetalleReadModel> {
    const data = await this.repo.obtenerParadaParaEntrega(idRuta, idParada);
    if (!data) {
      throw new NotFoundException(`Parada ${idParada} no encontrada en la ruta.`);
    }
    if (data.estadoRuta !== 'En_Curso') {
      throw new BadRequestException('La ruta no está En_Curso.');
    }
    if (data.idRepartidorAsignado !== idRepartidor) {
      throw new ForbiddenException('Esta ruta no está asignada a ti.');
    }

    const estadoEsperado: EstadoParada =
      input.estado === 'Entregado' ? 'Visitada' : 'Fallida';
    if (
      data.parada.estadoEjecucion !== null &&
      data.parada.estadoEjecucion !== 'Pendiente'
    ) {
      if (data.parada.estadoEjecucion === estadoEsperado) {
        const ruta = await this.repo.buscarPorId(idRuta);
        if (!ruta) {
          throw new NotFoundException(`Ruta ${idRuta} no encontrada.`);
        }
        return ruta;
      }
      throw new BadRequestException(
        'La parada ya tiene un resultado de entrega diferente.',
      );
    }
    if (data.parada.pedidos.length === 0) {
      throw new BadRequestException('La parada no tiene pedidos asociados.');
    }

    const fechaEntrega = input.fechaEntrega
      ? new Date(input.fechaEntrega)
      : new Date();
    if (Number.isNaN(fechaEntrega.getTime())) {
      throw new BadRequestException('La fecha de entrega no es válida.');
    }

    return this.repo.registrarEntrega({
      idRuta,
      idParada,
      estado: input.estado,
      fechaEntrega,
      observacion: input.observacion?.trim() || null,
    });
  }
}
