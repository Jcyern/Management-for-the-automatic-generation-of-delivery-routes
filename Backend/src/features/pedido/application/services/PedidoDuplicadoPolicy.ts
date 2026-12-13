/**
 * Helpers used to decide whether two orders represent the same delivery.
 */

/**
 * Drops seconds and milliseconds so two instants inside the same minute
 * compare as equal.
 *
 * @param fecha Instant to normalize.
 * @returns A copy of the instant with seconds and milliseconds set to zero.
 */
export function truncarAMinuto(fecha: Date): Date {
  const truncada = new Date(fecha);
  truncada.setSeconds(0, 0);
  return truncada;
}

/**
 * Normalizes free text so casing and repeated spaces do not hide duplicates.
 *
 * The comparison itself is case-insensitive; this helper makes the stored
 * value consistent by trimming the ends and collapsing internal whitespace.
 *
 * @param texto Text to normalize.
 * @returns The text without leading/trailing spaces and with single spaces.
 */
export function normalizarTextoPedido(texto: string): string {
  return texto.trim().replace(/\s+/g, ' ');
}
