import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Ruta } from '../../domain/Ruta.js';
import type { AsignarRutaInput } from '../dto/RutaDtos.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

/** Message returned when the same route is assigned to the same driver twice. */
export const ROUTE_ALREADY_ASSIGNED_MESSAGE =
  'Esta ruta ya se encuentra asignada a este repartidor.';

/** Message returned when the route already belongs to another driver. */
export const ROUTE_ASSIGNED_TO_OTHER_DRIVER_MESSAGE =
  'Esta ruta ya fue asignada a otro repartidor.';

/** Message returned when the driver already has a non-finished route. */
export const DRIVER_HAS_ACTIVE_ROUTE_MESSAGE =
  'El repartidor ya tiene una ruta activa asignada.';

/**
 * Assigns a pending route to a delivery driver after enforcing assignment
 * uniqueness at the route and driver level.
 */
export class AsignarRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(
    idRuta: number,
    input: AsignarRutaInput,
    idCoordinador: number,
  ): Promise<unknown> {
    const info = await this.repo.obtenerEstadoInfo(idRuta);
    if (!info) throw new NotFoundException(`Ruta ${idRuta} no encontrada`);

    const ruta = Ruta.desdeEstadoInfo(info);

    if (ruta.estado !== 'Pendiente') {
      throw new BadRequestException(
        'Solo se pueden asignar rutas en estado Pendiente.',
      );
    }

    if (info.validada && !info.validada.aprobadoRechazado) {
      throw new BadRequestException('No se puede asignar una ruta rechazada.');
    }

    if (info.asignada) {
      throw new ConflictException(
        info.asignada.idrepartidor === input.idRepartidor
          ? ROUTE_ALREADY_ASSIGNED_MESSAGE
          : ROUTE_ASSIGNED_TO_OTHER_DRIVER_MESSAGE,
      );
    }

    if (await this.repo.repartidorTieneRutaActiva(input.idRepartidor)) {
      throw new ConflictException(DRIVER_HAS_ACTIVE_ROUTE_MESSAGE);
    }

    return this.repo.crearAsignacion({
      idRuta,
      idCoordinador,
      idRepartidor: input.idRepartidor,
      fecha: new Date(input.fecha),
    });
  }
}
