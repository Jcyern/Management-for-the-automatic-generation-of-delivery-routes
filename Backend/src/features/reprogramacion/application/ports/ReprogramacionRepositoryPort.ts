import type { Reprogramacion } from '../../domain/Reprogramacion.js';
import type {
  ReprogramacionDetalleOutput,
  ReprogramacionFiltro,
} from '../dto/ReprogramacionDtos.js';

export const REPROGRAMACION_REPOSITORY = Symbol('REPROGRAMACION_REPOSITORY');

/** Stop state relevant to the reschedule request flow. */
export type EstadoParadaReprogramacion =
  | 'Pendiente'
  | 'Visitada'
  | 'Fallida'
  | 'Reprogramacion_Solicitada'
  | 'Reprogramada';

/** Stop and route data needed to validate a reschedule request. */
export interface ParadaParaReprogramar {
  id: number;
  estadoEjecucion: EstadoParadaReprogramacion | null;
  idRuta: number;
  /** Logistic coordinator that generated the route (request recipient). */
  idCoordinador: number;
  pedidos: number[];
  /** True when the stop already has a pending request. */
  solicitudPendiente: boolean;
}

/** Data persisted when a driver requests rescheduling for a whole stop. */
export interface CrearReprogramacionesData {
  idCoordinador: number;
  idRepartidor: number;
  idParada: number;
  pedidosIds: number[];
  fechaSolicitada: Date;
}

/** Persistence contract for reschedule requests. */
export interface ReprogramacionRepositoryPort {
  guardar(rep: Reprogramacion): Promise<Reprogramacion>;
  buscarPorId(id: number): Promise<Reprogramacion | null>;
  listar(filtro: ReprogramacionFiltro): Promise<ReprogramacionDetalleOutput[]>;
  buscarParadaParaReprogramar(
    idParada: number,
    idRepartidor: number,
  ): Promise<ParadaParaReprogramar | null>;
  solicitarReprogramaciones(
    data: CrearReprogramacionesData,
  ): Promise<Reprogramacion[]>;
  resolverPorParada(rep: Reprogramacion): Promise<Reprogramacion>;
}
