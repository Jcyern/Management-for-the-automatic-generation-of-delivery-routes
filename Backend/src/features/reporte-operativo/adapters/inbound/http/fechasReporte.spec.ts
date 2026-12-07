import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  parseFechaDesde,
  parseFechaHasta,
  validarRango,
} from './fechasReporte.js';

describe('fechasReporte', () => {
  it('keeps an exact ISO instant with offset', () => {
    const fecha = parseFechaDesde('2026-01-31T06:00:00.000Z');

    expect(fecha?.toISOString()).toBe('2026-01-31T06:00:00.000Z');
  });

  it('treats a date-time without timezone as UTC', () => {
    const fecha = parseFechaDesde('2026-01-31T06:00:00.000');

    expect(fecha?.toISOString()).toBe('2026-01-31T06:00:00.000Z');
  });

  it('interprets a date-only lower bound as UTC midnight', () => {
    const fecha = parseFechaDesde('2026-01-31');

    expect(fecha?.toISOString()).toBe('2026-01-31T00:00:00.000Z');
  });

  it('interprets a date-only upper bound as the end of the UTC day', () => {
    const fecha = parseFechaHasta('2026-01-31');

    expect(fecha?.toISOString()).toBe('2026-01-31T23:59:59.999Z');
  });

  it('includes the last instant of a local day when the client sends its offset', () => {
    const fecha = parseFechaHasta('2026-01-31T23:59:59.999-06:00');

    expect(fecha?.toISOString()).toBe('2026-02-01T05:59:59.999Z');
  });

  it('rejects an invalid date', () => {
    expect(() => parseFechaDesde('no-es-fecha')).toThrow(
      BadRequestException,
    );
  });

  it('rejects an inverted range', () => {
    expect(() =>
      validarRango(new Date('2026-02-01'), new Date('2026-01-01')),
    ).toThrow(BadRequestException);
  });

  it('accepts an equal or ascending range', () => {
    expect(() =>
      validarRango(new Date('2026-01-01'), new Date('2026-01-01')),
    ).not.toThrow();
  });
});
