import { describe, expect, it } from 'vitest';
import { Reporte } from './Reporte.js';
import { ReglaDeNegocioViolada } from '../../../shared/domain/DomainError.js';

describe('Reporte (Dominio)', () => {
  it('crea un reporte exitoso a tiempo', () => {
    const reporte = Reporte.crear(true, true, 'Entregado al cliente');
    expect(reporte.entregado).toBe(true);
    expect(reporte.enTiempo).toBe(true);
  });

  it('lanza error si no fue entregado pero se marca en tiempo', () => {
    expect(() => Reporte.crear(false, true, 'Fallido')).toThrow(ReglaDeNegocioViolada);
  });

  it('permite reportes no entregados a tiempo (Fallidos)', () => {
    const reporte = Reporte.crear(false, false, 'Cliente ausente');
    expect(reporte.entregado).toBe(false);
    expect(reporte.enTiempo).toBe(false);
  });
});