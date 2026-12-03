import type { RutaDetalleReadModel } from '../../domain/ruta.types.js';
import { aRutaDetalleOutput } from '../mappers/RutaResponseMapper.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

export class ListarMisRutasUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(idRepartidor: number): Promise<RutaDetalleReadModel[]> {
    return (await this.repo.listarMisRutas(idRepartidor)).map(aRutaDetalleOutput);
  }
}
