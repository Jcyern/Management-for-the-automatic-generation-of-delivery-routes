import { UbicacionNoResuelta } from '../../../../shared/domain/DomainError.js';
import type { CoordenadasPedido } from '../../domain/Pedido.js';
import type { GeocodificacionPort } from '../ports/GeocodificacionPort.js';

/**
 * Application policy that guarantees an order address is resolved before it
 * is persisted.
 *
 * Geocoding remains an outbound concern: this policy only depends on the
 * port, so the domain stays free of provider details and the use cases keep
 * orchestrating the operation.
 */
export class PedidoUbicacionPolicy {
  constructor(private readonly geocodificacion: GeocodificacionPort) {}

  /**
   * Resolves the address and rejects it when no valid coordinates are found.
   *
   * @param direccion Address supplied for the order.
   * @returns Valid coordinates for the address.
   * @throws {UbicacionNoResuelta} When the address cannot be geocoded.
   */
  async resolverObligatoria(direccion: string): Promise<CoordenadasPedido> {
    const coordenadas = await this.geocodificacion.geocodificar(direccion);

    if (!coordenadas) {
      throw new UbicacionNoResuelta(direccion);
    }

    return coordenadas;
  }
}
