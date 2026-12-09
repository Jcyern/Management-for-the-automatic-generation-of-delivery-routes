import { describe, expect, it } from 'vitest';
import { calcularFechaPrevista } from './PedidoFechaPrevistaPolicy.js';

const HORA_EN_MILISEGUNDOS = 60 * 60 * 1000;
const ahora = new Date('2026-11-30T12:00:00.000Z');

describe('PedidoFechaPrevistaPolicy', () => {
  it.each([
    ['urgente', 2],
    ['media', 24],
    ['baja', 48],
  ] as const)(
    'calcula la fecha para prioridad %s con %i horas de margen',
    (prioridad, horas) => {
      const fecha = calcularFechaPrevista(prioridad, ahora);

      expect(fecha.getTime()).toBe(
        ahora.getTime() + horas * HORA_EN_MILISEGUNDOS,
      );
    },
  );

  it('usa baja cuando no se indica prioridad', () => {
    const fecha = calcularFechaPrevista(undefined, ahora);

    expect(fecha.getTime()).toBe(
      ahora.getTime() + 48 * HORA_EN_MILISEGUNDOS,
    );
  });
});
