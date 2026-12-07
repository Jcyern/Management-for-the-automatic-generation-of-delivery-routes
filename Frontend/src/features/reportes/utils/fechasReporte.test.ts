import { describe, expect, it } from 'vitest';
import { finDiaIso, inicioDiaIso } from './fechasReporte';

describe('fechasReporte', () => {
  it('starts a date picker day at local midnight', () => {
    expect(inicioDiaIso('2026-01-31')).toBe(
      new Date(2026, 0, 31, 0, 0, 0, 0).toISOString(),
    );
  });

  it('ends a date picker day at the last local millisecond', () => {
    expect(finDiaIso('2026-01-31')).toBe(
      new Date(2026, 0, 31, 23, 59, 59, 999).toISOString(),
    );
  });

  it('keeps an ISO instant unchanged', () => {
    const valor = '2026-01-31T06:00:00.000Z';

    expect(inicioDiaIso(valor)).toBe(valor);
    expect(finDiaIso(valor)).toBe(valor);
  });
});
