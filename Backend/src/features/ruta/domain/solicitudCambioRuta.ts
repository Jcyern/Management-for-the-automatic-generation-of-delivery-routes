import {
  PREFIJO_SOLICITUD_CAMBIO_RUTA,
  type SolicitudCambioRutaPayload,
} from './ruta.types.js';

/**
 * Encodes a structured balance-review request in the observation column of the
 * existing supervisor validation, so no schema change is required.
 *
 * @param payload Criteria selected by the supervisor and their optional suggestions.
 * @returns The observation string consumed by the coordinator notification.
 */
export function serializarSolicitudCambioRuta(
  payload: SolicitudCambioRutaPayload,
): string {
  return `${PREFIJO_SOLICITUD_CAMBIO_RUTA}${JSON.stringify(payload)}`;
}
