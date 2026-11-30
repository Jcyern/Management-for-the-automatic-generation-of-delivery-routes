import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Ruta } from '../../domain/Ruta.js';
import type { AsignarRutaInput } from '../dto/RutaDtos.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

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
    if (!ruta.puedeAsignarse()) {
      if (ruta.estado !== 'Pendiente') {
        throw new BadRequestException(
          'Solo se pueden asignar rutas en estado Pendiente.',
        );
      }
      throw new BadRequestException(
        'Esta ruta ya fue asignada a un repartidor.',
      );
    }

    if (await this.repo.repartidorTieneRutaEnCurso(input.idRepartidor)) {
      throw new BadRequestException('El repartidor ya tiene una ruta en curso.');
    }

    return this.repo.crearAsignacion({
      idRuta,
      idCoordinador,
      idRepartidor: input.idRepartidor,
      fecha: new Date(input.fecha),
    });
  }
}
