import { Reprogramacion } from '../../domain/Reprogramacion.js';
import type { ReprogramacionRepositoryPort } from '../ports/ReprogramacionRepositoryPort.js';
import { aReprogramacionOutput } from '../mappers/ReprogramacionMapper.js';

export class SolicitarReprogramacionUseCase {
  constructor(private readonly repo: ReprogramacionRepositoryPort) {}

  async execute(idCoordinador: number, idRepartidor: number, idPedido: number) {
    const rep = Reprogramacion.solicitar(idCoordinador, idRepartidor, idPedido);
    const guardada = await this.repo.guardar(rep);
    return aReprogramacionOutput(guardada); // <-- Mapeado
  }
}