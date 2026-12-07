import { BadRequestException } from '@nestjs/common';

const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const FECHA_HORA_SIN_ZONA =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;

/**
 * Parses an ISO instant while treating a missing timezone as UTC.
 *
 * @param valor Raw date value received from the query string.
 * @param campo Query parameter name used in the error message.
 * @returns The parsed date.
 * @throws BadRequestException when the value is not a valid date.
 */
function parsearInstante(valor: string, campo: string): Date {
  const normalizado = FECHA_HORA_SIN_ZONA.test(valor) ? `${valor}Z` : valor;
  const fecha = new Date(normalizado);

  if (Number.isNaN(fecha.getTime())) {
    throw new BadRequestException(`${campo} no es una fecha válida.`);
  }

  return fecha;
}

/**
 * Resolves the inclusive lower bound of a report date range.
 *
 * Full ISO instants (including the offset sent by the frontend) are kept as-is.
 * Date-only values remain supported and are interpreted as UTC midnight.
 *
 * @param valor Raw `fechaDesde` query value.
 * @returns The lower bound, or `undefined` when no value was sent.
 */
export function parseFechaDesde(valor?: string): Date | undefined {
  if (!valor) return undefined;

  return SOLO_FECHA.test(valor)
    ? new Date(`${valor}T00:00:00.000Z`)
    : parsearInstante(valor, 'fechaDesde');
}

/**
 * Resolves the inclusive upper bound of a report date range.
 *
 * Full ISO instants are kept as-is. Date-only values remain supported and are
 * expanded to the last millisecond of the UTC day.
 *
 * @param valor Raw `fechaHasta` query value.
 * @returns The upper bound, or `undefined` when no value was sent.
 */
export function parseFechaHasta(valor?: string): Date | undefined {
  if (!valor) return undefined;

  return SOLO_FECHA.test(valor)
    ? new Date(`${valor}T23:59:59.999Z`)
    : parsearInstante(valor, 'fechaHasta');
}

/**
 * Rejects ranges where the lower bound is after the upper bound.
 *
 * @param desde Parsed lower bound.
 * @param hasta Parsed upper bound.
 * @throws BadRequestException when the range is inverted.
 */
export function validarRango(desde?: Date, hasta?: Date): void {
  if (desde && hasta && desde.getTime() > hasta.getTime()) {
    throw new BadRequestException(
      'fechaDesde no puede ser posterior a fechaHasta.',
    );
  }
}
