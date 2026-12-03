import type {
  RepartidorEnFlota,
  VehiculoEnFlota,
} from '../ports/FlotaRepositoryPort.js';

export interface CrearFlotaInput {
  nombre: string;
}

export interface ActualizarFlotaInput {
  nombre?: string;
}

export interface FlotaOutput {
  id: number;
  nombre: string;
}

export interface FlotaConRelacionesOutput {
  id: number;
  nombre: string;
  vehiculos: VehiculoEnFlota[];
  repartidores: RepartidorEnFlota[];
}