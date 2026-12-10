import type { DistribucionReporte, TipoPedidoReporte } from '../dto/ReporteDtos.js';

/** Fixed priority order shared by every report distribution. */
export const PRIORIDAD_ORDEN = ['baja', 'media', 'urgente'] as const;

/** Human-readable labels for the priority values. */
export const PRIORIDAD_ETIQUETAS: Record<string, string> = {
  baja: 'Baja',
  media: 'Media',
  urgente: 'Urgente',
};

/** Fixed delivery-type order shared by every report distribution. */
export const TIPO_ORDEN: TipoPedidoReporte[] = [
  'paqueteria',
  'perecederos',
  'documentos',
  'sin_clasificar',
];

/** Human-readable labels for the delivery-type values. */
export const TIPO_ETIQUETAS: Record<TipoPedidoReporte, string> = {
  paqueteria: 'Paquetería',
  perecederos: 'Perecederos',
  documentos: 'Documentos',
  sin_clasificar: 'Sin clasificar',
};

/**
 * Rounds a numeric value to two decimals.
 *
 * @param valor Value to round.
 * @returns The rounded value.
 */
export function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/**
 * Calculates a percentage with two decimals.
 *
 * @param cantidad Part of the total.
 * @param total Total amount.
 * @returns The percentage, or zero when the total is zero.
 */
export function porcentaje(cantidad: number, total: number): number {
  return total === 0 ? 0 : redondear((cantidad / total) * 100);
}

/**
 * Builds a distribution with a fixed set of buckets, including empty ones.
 *
 * @param items Rows to classify.
 * @param valores Buckets to report, in display order.
 * @param etiquetas Labels for each bucket.
 * @param obtenerValor Returns the bucket of a row.
 * @returns One entry per bucket with its count and percentage.
 */
export function distribucionFija<T>(
  items: T[],
  valores: readonly string[],
  etiquetas: Record<string, string>,
  obtenerValor: (item: T) => string,
): DistribucionReporte[] {
  const total = items.length;

  return valores.map((valor) => {
    const cantidad = items.filter(
      (item) => obtenerValor(item) === valor,
    ).length;

    return {
      etiqueta: etiquetas[valor] ?? valor,
      cantidad,
      porcentaje: porcentaje(cantidad, total),
    };
  });
}
