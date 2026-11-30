import { NotFoundException } from '@nestjs/common';
import type { RutaDetalleReadModel } from '../../domain/ruta.types.js';
import { aRutaDetalleOutput } from '../mappers/RutaResponseMapper.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

export class ObtenerRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(id: number): Promise<RutaDetalleReadModel> {
    const ruta = await this.repo.buscarPorId(id);
    if (!ruta) throw new NotFoundException(`Ruta ${id} no encontrada`);
    return aRutaDetalleOutput(ruta);
  }
}
