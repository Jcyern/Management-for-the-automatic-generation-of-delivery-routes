import { describe, expect, it } from 'vitest';
import { Reprogramacion } from './Reprogramacion.js';
import { ReglaDeNegocioViolada } from '../../../shared/domain/DomainError.js';

describe('Reprogramacion (Dominio)', () => {
  const fechaFutura = new Date(Date.now() + 24 * 60 * 60 * 1000);

  it('crea una solicitud en estado pendiente', () => {
    const rep = Reprogramacion.solicitar(1, 2, 3, 10);
    expect(rep.resultado).toBeNull();
    expect(rep.fechaResultado).toBeNull();
    expect(rep.fechaReprogramada).toBeNull();
    expect(rep.idParada).toBe(10);
  });

  it('permite resolver una solicitud pendiente', () => {
    const rep = Reprogramacion.solicitar(1, 2, 3, 10);
    const resuelta = rep.resolver(true, fechaFutura);

    expect(resuelta.resultado).toBe(true);
    expect(resuelta.fechaResultado).toBeInstanceOf(Date);
    expect(resuelta.fechaReprogramada).toEqual(fechaFutura);
  });

  it('exige la fecha nueva al aprobar', () => {
    const rep = Reprogramacion.solicitar(1, 2, 3, 10);
    expect(() => rep.resolver(true)).toThrow(ReglaDeNegocioViolada);
  });

  it('no guarda fecha reprogramada al rechazar', () => {
    const rep = Reprogramacion.solicitar(1, 2, 3, 10);
    const resuelta = rep.resolver(false, fechaFutura);

    expect(resuelta.resultado).toBe(false);
    expect(resuelta.fechaReprogramada).toBeNull();
  });

  it('lanza error al intentar resolver dos veces', () => {
    const rep = Reprogramacion.solicitar(1, 2, 3, 10).resolver(true, fechaFutura);
    expect(() => rep.resolver(false)).toThrow(ReglaDeNegocioViolada);
  });
});
