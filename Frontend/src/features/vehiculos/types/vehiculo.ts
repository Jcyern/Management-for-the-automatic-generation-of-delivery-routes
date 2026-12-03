/** Fleet reference embedded in a vehicle response. */
export interface FlotaResumen {
  id: number;
  nombre: string;
}

/** Vehicle as returned by GET /vehiculo. */
export interface Vehiculo {
  id: number;
  capacidad: number;
  flota: FlotaResumen;
}

/** Payload accepted by the create and update endpoints. */
export interface VehiculoInput {
  capacidad: number;
  idFlota: number;
}

/** Response of POST, PUT and DELETE /vehiculo. */
export interface VehiculoResumen {
  id: number;
  capacidad: number;
  idFlota: number;
}
