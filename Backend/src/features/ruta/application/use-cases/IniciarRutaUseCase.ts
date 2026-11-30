import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Ruta } from '../../domain/Ruta.js';
import type { RutaResumenReadModel } from '../../domain/ruta.types.js';
import type { IniciarRutaInput } from '../dto/RutaDtos.js';
import { aRutaResumenOutput } from '../mappers/RutaResponseMapper.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';
import type { VehiculoRutaPort } from '../ports/VehiculoRutaPort.js';

export class IniciarRutaUseCase {
  constructor(
    private readonly repo: RutaRepositoryPort,
    private readonly vehiculos: VehiculoRutaPort,
  ) {}

  async execute(
    idRuta: number,
    input: IniciarRutaInput,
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

    const vehiculo = await this.vehiculos.obtenerVehiculo(input.idVehiculo);
    if (!vehiculo) {
      throw new BadRequestException(`El vehículo ${input.idVehiculo} no existe.`);
    }

    const cantidadPedidos = info.pedidosCount ?? 0;
    if (cantidadPedidos > vehiculo.capacidad) {
      throw new BadRequestException(
        `La ruta supera la capacidad del vehículo: ${cantidadPedidos} pedidos > ${vehiculo.capacidad}.`,
      );
    }

    const idFlotaRepartidor = await this.vehiculos.obtenerIdFlotaRepartidor(
      idRepartidor,
    );
    if (idFlotaRepartidor === null) {
      throw new BadRequestException(`El repartidor ${idRepartidor} no existe.`);
    }
    if (idFlotaRepartidor !== vehiculo.idFlota) {
      throw new BadRequestException(
        'El vehículo no pertenece a la flota del repartidor asignado.',
      );
    }

    return aRutaResumenOutput(
      await this.repo.iniciarRuta({
        idRuta,
        idRepartidor,
        idVehiculo: input.idVehiculo,
      }),
    );
  }
}
