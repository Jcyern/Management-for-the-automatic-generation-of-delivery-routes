import type { Ruta } from '../types/ruta';

/** Visual status shown for a route, including its supervisor decision. */
export type EstadoVisualRuta =
  | 'Pendiente'
  | 'Validada'
  | 'Rechazada'
  | 'En curso'
  | 'Terminada';

/**
 * Resolves the route label shown in the interface.
 *
 * Pending routes with a validation record are shown as approved or rejected
 * without changing the persisted lifecycle state.
 *
 * @param ruta Route to inspect.
 * @returns The visual route status.
 */
export function obtenerEstadoVisualRuta(ruta: Ruta): EstadoVisualRuta {
  if (ruta.estado === 'En_Curso') return 'En curso';
  if (ruta.estado === 'Terminada') return 'Terminada';
  if (ruta.validada) {
    return ruta.validada.aprobadoRechazado ? 'Validada' : 'Rechazada';
  }
  return 'Pendiente';
}
