import type { Reprogramacion } from '../../domain/Reprogramacion.js';

export const REPROGRAMACION_REPOSITORY = Symbol('REPROGRAMACION_REPOSITORY');

export interface ReprogramacionRepositoryPort {
  guardar(rep: Reprogramacion): Promise<Reprogramacion>;
  buscarPorId(id: number): Promise<Reprogramacion | null>;
  listar(): Promise<Reprogramacion[]>;
}