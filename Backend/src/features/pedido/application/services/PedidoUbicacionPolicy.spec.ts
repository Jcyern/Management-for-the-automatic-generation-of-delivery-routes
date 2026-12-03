import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UbicacionNoResuelta } from '../../../../shared/domain/DomainError.js';
import type { GeocodificacionPort } from '../ports/GeocodificacionPort.js';
import { PedidoUbicacionPolicy } from './PedidoUbicacionPolicy.js';

const geocodificacion = vi.hoisted(() => ({
  geocodificar: vi.fn(),
}));

describe('PedidoUbicacionPolicy', () => {
  let policy: PedidoUbicacionPolicy;

  beforeEach(() => {
    vi.resetAllMocks();
    policy = new PedidoUbicacionPolicy(geocodificacion as GeocodificacionPort);
  });

  it('devuelve las coordenadas cuando la dirección se resuelve', async () => {
    const coordenadas = { latitud: 23.1, longitud: -82.4 };
    geocodificacion.geocodificar.mockResolvedValue(coordenadas);

    await expect(policy.resolverObligatoria('Calle 23 #10')).resolves.toEqual(
      coordenadas,
    );
    expect(geocodificacion.geocodificar).toHaveBeenCalledWith('Calle 23 #10');
  });

  it('rechaza la dirección cuando no se resuelven coordenadas', async () => {
    geocodificacion.geocodificar.mockResolvedValue(null);

    await expect(
      policy.resolverObligatoria('Dirección inexistente'),
    ).rejects.toBeInstanceOf(UbicacionNoResuelta);
  });
});
