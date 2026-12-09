import type { PrioridadPedido } from '../../domain/Pedido.js';

const HORAS_POR_PRIORIDAD: Record<PrioridadPedido, number> = {
  urgente: 2,
  media: 24,
  baja: 48,
};

const MILISEGUNDOS_POR_HORA = 60 * 60 * 1000;

/**
 * Calculates the expected delivery date from the order priority.
 *
 * The offset is applied to the provided instant so callers can create
 * deterministic orders in tests. When no priority is provided, the lowest
 * priority is used to match the persistence default.
 *
 * @param prioridad Order priority, if the client provided one.
 * @param ahora Instant used as the base for the calculation.
 * @returns The expected delivery date.
 */
export function calcularFechaPrevista(
  prioridad: PrioridadPedido | null | undefined,
  ahora: Date = new Date(),
): Date {
  const horas = HORAS_POR_PRIORIDAD[prioridad ?? 'baja'];
  return new Date(ahora.getTime() + horas * MILISEGUNDOS_POR_HORA);
}
