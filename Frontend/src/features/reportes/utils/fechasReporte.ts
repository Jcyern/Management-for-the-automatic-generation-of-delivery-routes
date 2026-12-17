const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

function instanteLocal(
  valor: string,
  hora: number,
  minuto: number,
  segundo: number,
  milisegundo: number,
): string {
  if (!SOLO_FECHA.test(valor)) return valor;

  const [anio, mes, dia] = valor.split('-').map(Number);
  return new Date(
    anio,
    mes - 1,
    dia,
    hora,
    minuto,
    segundo,
    milisegundo,
  ).toISOString();
}

/**
 * Converts a `YYYY-MM-DD` input from a date picker into the first instant of
 * that day in the browser timezone.
 *
 * Full ISO instants are returned unchanged.
 *
 * @param valor Date input value.
 * @returns An ISO instant suitable for the report query.
 */
export function inicioDiaIso(valor: string): string {
  return instanteLocal(valor, 0, 0, 0, 0);
}

/**
 * Converts a `YYYY-MM-DD` input from a date picker into the last instant of
 * that day in the browser timezone.
 *
 * Full ISO instants are returned unchanged.
 *
 * @param valor Date input value.
 * @returns An ISO instant suitable for the report query.
 */
export function finDiaIso(valor: string): string {
  return instanteLocal(valor, 23, 59, 59, 999);
}

/**
 * Filtra las entradas "Sin clasificar" de una distribución.
 * Mantenido por compatibilidad con datos legacy.
 */
export function filtrarSinClasificar<T extends { etiqueta: string }>(
  distribucion: T[],
): T[] {
  return distribucion.filter(
    (fila) => fila.etiqueta.toLowerCase() !== 'sin clasificar',
  );
}
