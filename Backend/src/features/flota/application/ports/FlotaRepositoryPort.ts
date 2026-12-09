import type { Flota } from '../../domain/Flota.js';

export const FLOTA_REPOSITORY = Symbol('FLOTA_REPOSITORY');

/**
 * Vehículo tal y como lo expone la flota.
 * `flotaID` se mantiene para no alterar el contrato HTTP actual de GET /flota.
 */
export interface VehiculoEnFlota {
  id: number;
  capacidad: number;
  flotaID: number;
}

/** Repartidor tal y como lo expone la flota. */
export interface RepartidorEnFlota {
  idUser: number;
  nombre: string;
  edad: number;
  idFlota: number;
}

export interface FlotaConRelaciones {
  id: number;
  nombre: string;
  vehiculos: VehiculoEnFlota[];
  repartidores: RepartidorEnFlota[];
}

export interface FlotaRepositoryPort {
  guardar(flota: Flota): Promise<Flota>;
  buscarPorId(id: number): Promise<Flota | null>;
  buscarPorNombre(nombre: string): Promise<Flota | null>;
  listar(): Promise<FlotaConRelaciones[]>;
  obtenerConRelaciones(id: number): Promise<FlotaConRelaciones | null>;
  tieneDependencias(id: number): Promise<boolean>;
  eliminar(id: number): Promise<Flota>;
}