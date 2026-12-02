import { describe, expect, it } from 'vitest';
import { Reprogramacion } from './Reprogramacion.js';
import { ReglaDeNegocioViolada } from '../../../shared/domain/DomainError.js';

describe('Reprogramacion (Dominio)', () => {
  it('crea una solicitud en estado pendiente', () => {
    const rep = Reprogramacion.solicitar(1, 2, 3);
    expect(rep.resultado).toBeNull();
    expect(rep.fechaResultado).toBeNull();
  });

  it('permite resolver una solicitud pendiente', () => {
    const rep = Reprogramacion.solicitar(1, 2, 3);
    const resuelta = rep.resolver(true);
    
    expect(resuelta.resultado).toBe(true);
    expect(resuelta.fechaResultado).toBeInstanceOf(Date);
  });

  it('lanza error al intentar resolver dos veces', () => {
    const rep = Reprogramacion.solicitar(1, 2, 3).resolver(true);
    expect(() => rep.resolver(false)).toThrow(ReglaDeNegocioViolada);
  });
});