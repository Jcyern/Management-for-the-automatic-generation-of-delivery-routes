import { ConflictException, Injectable } from '@nestjs/common';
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

/** Input required to assign a route to a delivery driver. */
export interface AsignarRutaInput {
  idRuta: number;
  idRepartidor: number;
  idCoordinador: number;
  fecha: Date;
  idRepartidorAsignado: number | null;
}

/**
 * Assigns a pending route to a delivery driver after enforcing assignment
 * uniqueness at the route and driver level.
 */
@Injectable()
export class AsignarRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(input: AsignarRutaInput) {
    const existente = await this.repo.findAssignment(
      input.idRuta,
      input.idRepartidor,
    );

    if (
      existente ||
      input.idRepartidorAsignado === input.idRepartidor
    ) {
      throw new ConflictException(ROUTE_ALREADY_ASSIGNED_MESSAGE);
    }

    if (input.idRepartidorAsignado !== null) {
      throw new ConflictException(ROUTE_ASSIGNED_TO_OTHER_DRIVER_MESSAGE);
    }

    const rutaActiva = await this.repo.findActiveAssignmentByDriver(
      input.idRepartidor,
    );
    if (rutaActiva) {
      throw new ConflictException(DRIVER_HAS_ACTIVE_ROUTE_MESSAGE);
    }

    return this.repo.createAssignment({
      idRuta: input.idRuta,
      idcoordinador: input.idCoordinador,
      idrepartidor: input.idRepartidor,
      fecha: input.fecha,
    });
  }
}
