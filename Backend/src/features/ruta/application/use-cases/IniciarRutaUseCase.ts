import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Ruta } from '../../domain/Ruta.js';
import type { RutaResumenReadModel } from '../../domain/ruta.types.js';
import type { IniciarRutaInput } from '../dto/RutaDtos.js';
import { aRutaResumenOutput } from '../mappers/RutaResponseMapper.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

export class IniciarRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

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

    return aRutaResumenOutput(
      await this.repo.iniciarRuta({
        idRuta,
        idRepartidor,
        idVehiculo: input.idVehiculo,
      }),
    );
  }
}
