import type { Reprogramacion } from '../../domain/Reprogramacion.js';
import type {
  ReprogramacionDetalleOutput,
  ReprogramacionFiltro,
} from '../dto/ReprogramacionDtos.js';

export const REPROGRAMACION_REPOSITORY = Symbol('REPROGRAMACION_REPOSITORY');

/** Persistence contract for reschedule requests. */
export interface ReprogramacionRepositoryPort {
  guardar(rep: Reprogramacion): Promise<Reprogramacion>;
  buscarPorId(id: number): Promise<Reprogramacion | null>;
  listar(filtro: ReprogramacionFiltro): Promise<ReprogramacionDetalleOutput[]>;
  buscarPedidoDeRepartidor(
    idPedido: number,
    idRepartidor: number,
  ): Promise<{ id: number; idCoordinador: number } | null>;
}
