import type { RutaResumenReadModel } from '../../domain/ruta.types.js';
import { aRutaResumenOutput } from '../mappers/RutaResponseMapper.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

export class ListarRutasUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(): Promise<RutaResumenReadModel[]> {
    return (await this.repo.listar()).map(aRutaResumenOutput);
  }
}
