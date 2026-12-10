import type { SolicitudCambioRutaPayload } from '../types/ruta';

/** Marker shared with the backend to encode balance-review requests. */
export const PREFIJO_SOLICITUD_CAMBIO_RUTA = '[SOLICITUD_AJUSTE_RUTA]';

/**
 * Decodes the structured balance-review request stored in the observations of
 * a supervisor rejection.
 *
 * @param observaciones Observations attached to the route validation.
 * @returns The decoded request, or null when it is a free-text rejection.
 */
export function parsearSolicitudCambio(
  observaciones?: string | null,
): SolicitudCambioRutaPayload | null {
  if (!observaciones?.startsWith(PREFIJO_SOLICITUD_CAMBIO_RUTA)) return null;

  try {
    const data = JSON.parse(
      observaciones.slice(PREFIJO_SOLICITUD_CAMBIO_RUTA.length),
    ) as Partial<SolicitudCambioRutaPayload> | null;
    if (!data || typeof data !== 'object') return null;

    return {
      cambiarProporcion: data.cambiarProporcion === true,
      cambiarCantidad: data.cambiarCantidad === true,
      cambiarZonas: data.cambiarZonas === true,
      proporcionSugerida:
        typeof data.proporcionSugerida === 'number'
          ? data.proporcionSugerida
          : null,
      cantidadSugerida:
        typeof data.cantidadSugerida === 'number'
          ? data.cantidadSugerida
          : null,
      zonasSugeridasIds: Array.isArray(data.zonasSugeridasIds)
        ? data.zonasSugeridasIds.filter(
            (id): id is number => typeof id === 'number',
          )
        : [],
      observaciones:
        typeof data.observaciones === 'string' ? data.observaciones : null,
    };
  } catch {
    return null;
  }
}

/**
 * Describes the criteria selected in a balance-review request.
 *
 * @param payload Decoded supervisor request.
 * @param zonas Zones available in the workspace, used to resolve suggested IDs.
 * @returns Human-readable labels for the notification.
 */
export function describirCriteriosSolicitados(
  payload: SolicitudCambioRutaPayload,
  zonas: Array<{ id: number; nombre: string }> = [],
): string[] {
  const criterios: string[] = [];
  if (payload.cambiarProporcion) {
    criterios.push(
      payload.proporcionSugerida !== null
        ? `Proporción clasificada: ${payload.proporcionSugerida}%`
        : 'Proporción de pedidos clasificados',
    );
  }
  if (payload.cambiarCantidad) {
    criterios.push(
      payload.cantidadSugerida !== null
        ? `Cantidad total de pedidos: ${payload.cantidadSugerida}`
        : 'Cantidad total de pedidos',
    );
  }
  if (payload.cambiarZonas) {
    const nombres = payload.zonasSugeridasIds
      .map(
        (id) => zonas.find((zona) => zona.id === id)?.nombre ?? `Zona #${id}`,
      )
      .join(', ');
    criterios.push(nombres ? `Zonas cubiertas: ${nombres}` : 'Zonas cubiertas');
  }
  return criterios;
}

/** Editable balance values used by the route edit modal. */
export interface ValoresEquilibrioEditables {
  proporcion: string;
  cantidad: string;
  zonasIds: number[];
}

/**
 * Applies only the criteria explicitly requested by the supervisor to the
 * current values of the edit form.
 *
 * A requested zones change with an empty array means "leave the route without
 * covered zones", so it must clear the current selection.
 *
 * @param solicitud Decoded supervisor request.
 * @param actuales Current values shown in the edit form.
 * @returns The values the edit form must use.
 */
export function aplicarSolicitudCambioAValores(
  solicitud: SolicitudCambioRutaPayload,
  actuales: ValoresEquilibrioEditables,
): ValoresEquilibrioEditables {
  return {
    proporcion:
      solicitud.cambiarProporcion && solicitud.proporcionSugerida !== null
        ? String(solicitud.proporcionSugerida)
        : actuales.proporcion,
    cantidad:
      solicitud.cambiarCantidad && solicitud.cantidadSugerida !== null
        ? String(solicitud.cantidadSugerida)
        : actuales.cantidad,
    zonasIds: solicitud.cambiarZonas
      ? [...new Set(solicitud.zonasSugeridasIds)]
      : actuales.zonasIds,
  };
}
