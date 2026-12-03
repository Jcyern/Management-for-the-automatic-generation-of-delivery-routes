import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Ruta } from '../../domain/Ruta.js';
import type { RutaEliminadaOutput } from '../dto/RutaDtos.js';
import { aRutaEliminadaOutput } from '../mappers/RutaResponseMapper.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

export class EliminarRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(id: number): Promise<RutaEliminadaOutput> {
    const info = await this.repo.obtenerEstadoInfo(id);
    if (!info) throw new NotFoundException(`Ruta ${id} no encontrada`);

    if (info.estado === 'En_Curso' || info.estado === 'Terminada') {
      throw new BadRequestException(
        'No se puede eliminar la ruta porque ya está en curso o terminada.',
      );
    }

    await this.repo.eliminar(id);
    return aRutaEliminadaOutput(id);
  }
}
