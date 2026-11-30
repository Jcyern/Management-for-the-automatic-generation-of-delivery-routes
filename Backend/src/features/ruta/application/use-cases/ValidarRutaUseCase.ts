import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Ruta } from '../../domain/Ruta.js';
import type { ValidarRutaInput } from '../dto/RutaDtos.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

export class ValidarRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(
    idRuta: number,
    input: ValidarRutaInput,
    idSupervisor: number,
  ): Promise<unknown> {
    const info = await this.repo.obtenerEstadoInfo(idRuta);
    if (!info) throw new NotFoundException(`Ruta ${idRuta} no encontrada`);

    const ruta = Ruta.desdeEstadoInfo(info);
    if (!ruta.puedeValidarse()) {
      if (ruta.estado !== 'Pendiente') {
        throw new BadRequestException(
          'Solo se pueden validar rutas en estado Pendiente.',
        );
      }
      throw new BadRequestException('Esta ruta ya fue validada.');
    }

    return this.repo.crearValidacion({
      idRuta,
      idSupervisor,
      fecha: new Date(input.fecha),
      observaciones: input.observaciones ?? null,
      aprobadoRechazado: input.aprobadoRechazado,
    });
  }
}
