import type { Coordenadas } from '../../geo.types.js';

export const GEOCODING_CACHE = Symbol('GEOCODING_CACHE');

export interface GuardarGeocodingInput {
  direccionNormalizada: string;
  latitud: number;
  longitud: number;
  proveedor: string;
}

export interface GeocodingCachePort {
  buscar(direccionNormalizada: string): Promise<Coordenadas | null>;
  guardar(input: GuardarGeocodingInput): Promise<void>;
}
