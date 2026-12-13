import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Ruta } from '../../domain/Ruta.js';
import type { AsignarRutaInput } from '../dto/RutaDtos.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';
import type { VehiculoRutaPort } from '../ports/VehiculoRutaPort.js';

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
 * Message returned when the vehicle programmed for the route belongs to a
 * different fleet than the assigned driver.
 */
export const VEHICLE_NOT_IN_DRIVER_FLEET_MESSAGE =
  'El vehículo asignado a la ruta no pertenece a la flota del repartidor.';

/**
 * Assigns a pending route to a delivery driver after enforcing assignment
 * uniqueness at the route and driver level.
 *
 * When the route already has a programmed vehicle, it must belong to the
 * driver's fleet so a driver can never drive a vehicle from another fleet.
 */
export class AsignarRutaUseCase {
  constructor(
    private readonly repo: RutaRepositoryPort,
    private readonly vehiculos: VehiculoRutaPort,
  ) {}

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

    if (info.idVehiculo != null) {
      const [vehiculo, idFlotaRepartidor] = await Promise.all([
        this.vehiculos.obtenerVehiculo(info.idVehiculo),
        this.vehiculos.obtenerIdFlotaRepartidor(input.idRepartidor),
      ]);

      if (!vehiculo) {
        throw new BadRequestException(
          `El vehículo ${info.idVehiculo} no existe.`,
        );
      }
      if (idFlotaRepartidor === null) {
        throw new BadRequestException(
          `El repartidor ${input.idRepartidor} no existe.`,
        );
      }
      if (vehiculo.idFlota !== idFlotaRepartidor) {
        throw new BadRequestException(VEHICLE_NOT_IN_DRIVER_FLEET_MESSAGE);
      }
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
