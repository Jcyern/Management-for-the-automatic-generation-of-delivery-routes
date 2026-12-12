import { describe, expect, it } from 'vitest';
import {
  normalizarTextoPedido,
  truncarAMinuto,
} from './PedidoDuplicadoPolicy.js';

describe('PedidoDuplicadoPolicy', () => {
  it('elimina segundos y milisegundos', () => {
    const fecha = new Date('2026-12-10T18:43:58.517Z');

    expect(truncarAMinuto(fecha).toISOString()).toBe(
      '2026-12-10T18:43:00.000Z',
    );
  });

  it('no modifica la fecha original', () => {
    const fecha = new Date('2026-12-10T18:43:58.517Z');

    truncarAMinuto(fecha);

    expect(fecha.toISOString()).toBe('2026-12-10T18:43:58.517Z');
  });

  it('normaliza espacios en los extremos y repetidos', () => {
    expect(normalizarTextoPedido('  Ana   Pérez  ')).toBe('Ana Pérez');
  });
});
