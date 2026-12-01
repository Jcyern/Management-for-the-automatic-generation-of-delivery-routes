import { RecursoNoEncontrado } from '../../../../shared/domain/DomainError.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { aReprogramacionOutput } from '../mappers/ReprogramacionMapper.js';

export class ResolverReprogramacionUseCase {
  constructor(private readonly repo: ReprogramacionRepositoryPort) {}

  async execute(id: number, resultado: boolean) {
    const rep = await this.repo.buscarPorId(id);
    if (!rep) throw new RecursoNoEncontrado('Reprogramacion', id);

    const actualizada = rep.resolver(resultado);
    const guardada = await this.repo.guardar(actualizada);
    return aReprogramacionOutput(guardada); // <-- Mapeado
  }
}