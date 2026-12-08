import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Ruta } from '../../domain/Ruta.js';
import type { RutaResumenReadModel } from '../../domain/ruta.types.js';
import { aRutaResumenOutput } from '../mappers/RutaResponseMapper.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

export class TerminarRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(
    idRuta: number,
    idRepartidor: number,
  ): Promise<RutaResumenReadModel> {
    const info = await this.repo.obtenerEstadoInfo(idRuta);
    if (!info) throw new NotFoundException(`Ruta ${idRuta} no encontrada`);

    const ruta = Ruta.desdeEstadoInfo(info);
    if (!ruta.puedeTerminarse(idRepartidor)) {
      if (ruta.estado !== 'En_Curso') {
        throw new BadRequestException('La ruta no está En_Curso.');
      }
      throw new BadRequestException('No eres el repartidor de esta ruta.');
    }
    if (info.paradasPendientes > 0) {
      throw new BadRequestException(
        'Registra todas las paradas antes de terminar la ruta.',
      );
    }

    return aRutaResumenOutput(await this.repo.terminarRuta(idRuta));
  }
}
