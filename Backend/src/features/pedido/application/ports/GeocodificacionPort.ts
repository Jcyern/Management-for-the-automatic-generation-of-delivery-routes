import type { CoordenadasPedido } from '../../domain/Pedido.js';

export const GEOCODIFICACION_PEDIDO_PORT = Symbol(
  'GEOCODIFICACION_PEDIDO_PORT',
);

export interface GeocodificacionPort {
  geocodificar(direccion: string): Promise<CoordenadasPedido | null>;
}
