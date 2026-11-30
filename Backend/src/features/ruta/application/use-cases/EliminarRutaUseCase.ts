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

    const ruta = Ruta.desdeEstadoInfo(info);

    if ((info.pedidosCount ?? 0) > 0 || (info.paradasCount ?? 0) > 0) {
      throw new BadRequestException(
        'No se puede eliminar la ruta porque tiene pedidos o paradas asociadas.',
      );
    }
    if (info.asignada || info.validada) {
      throw new BadRequestException(
        'No se puede eliminar la ruta porque ya tiene asignaciones o validaciones.',
      );
    }
    if (!ruta.puedeEliminarse()) {
      throw new BadRequestException('No se puede eliminar la ruta.');
    }

    await this.repo.eliminar(id);
    return aRutaEliminadaOutput(id);
  }
}
