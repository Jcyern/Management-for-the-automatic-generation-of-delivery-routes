import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Ruta } from '../../domain/Ruta.js';
import type { RutaResumenReadModel } from '../../domain/ruta.types.js';
import { aRutaResumenOutput } from '../mappers/RutaResponseMapper.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';
import type { VehiculoRutaPort } from '../ports/VehiculoRutaPort.js';

/**
 * Starts a validated route assigned to the authenticated driver.
 *
 * The vehicle was chosen when the route was generated, so it is read from the
 * route itself instead of being requested again. Its fleet is re-validated
 * against the driver's fleet as a safety net.
 */
export class IniciarRutaUseCase {
  constructor(
    private readonly repo: RutaRepositoryPort,
    private readonly vehiculos: VehiculoRutaPort,
  ) {}

  async execute(
    idRuta: number,
    idRepartidor: number,
  ): Promise<RutaResumenReadModel> {
    const info = await this.repo.obtenerEstadoInfo(idRuta);
    if (!info) throw new NotFoundException(`Ruta ${idRuta} no encontrada`);

    const ruta = Ruta.desdeEstadoInfo(info);
    if (!ruta.puedeIniciarse(idRepartidor)) {
      if (ruta.estado !== 'Pendiente') {
        throw new BadRequestException('La ruta no está en estado Pendiente.');
      }
      if (!info.validada?.aprobadoRechazado) {
        throw new BadRequestException(
          'No se puede iniciar una ruta que no ha sido aprobada.',
        );
      }
      throw new BadRequestException('Esta ruta no está asignada a ti.');
    }

    if (info.idVehiculo == null) {
      throw new BadRequestException(
        'La ruta no tiene vehículo asignado. Vuelve a generarla para asignar uno.',
      );
    }

    const vehiculo = await this.vehiculos.obtenerVehiculo(info.idVehiculo);
    if (!vehiculo) {
      throw new BadRequestException(`El vehículo ${info.idVehiculo} no existe.`);
    }

    const idFlotaRepartidor = await this.vehiculos.obtenerIdFlotaRepartidor(
      idRepartidor,
    );
    if (idFlotaRepartidor === null) {
      throw new BadRequestException(`El repartidor ${idRepartidor} no existe.`);
    }
    if (idFlotaRepartidor !== vehiculo.idFlota) {
      throw new BadRequestException(
        'El vehículo asignado a la ruta no pertenece a la flota del repartidor.',
      );
    }

    const cantidadPedidos = info.pedidosCount ?? 0;
    if (cantidadPedidos > vehiculo.capacidad) {
      throw new BadRequestException(
        `La ruta supera la capacidad del vehículo: ${cantidadPedidos} pedidos > ${vehiculo.capacidad}.`,
      );
    }

    return aRutaResumenOutput(
      await this.repo.iniciarRuta({
        idRuta,
        idRepartidor,
        idVehiculo: info.idVehiculo,
      }),
    );
  }
}
