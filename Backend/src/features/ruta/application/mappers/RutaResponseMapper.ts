import type {
  RutaCreadaReadModel,
  RutaDetalleReadModel,
  RutaResumenReadModel,
} from '../../domain/ruta.types.js';
import type { RutaEliminadaOutput } from '../dto/RutaDtos.js';

/**
 * Los read models ya tienen la forma exacta de la respuesta HTTP que dejó el
 * PR #73. Estos mappers solo fijan el tipo de salida; no transforman campos.
 */
export function aRutaResumenOutput(
  ruta: RutaResumenReadModel,
): RutaResumenReadModel {
  return ruta;
}

export function aRutaDetalleOutput(
  ruta: RutaDetalleReadModel,
): RutaDetalleReadModel {
  return ruta;
}

export function aRutaCreadaOutput(
  ruta: RutaCreadaReadModel,
): RutaCreadaReadModel {
  return ruta;
}

export function aRutaEliminadaOutput(id: number): RutaEliminadaOutput {
  return { id };
}
