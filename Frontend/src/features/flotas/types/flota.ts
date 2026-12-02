/** Vehicle summary embedded in a fleet response. */
export interface VehiculoEnFlota {
  id: number;
  capacidad: number;
  flotaID: number;
}

/** Delivery driver summary embedded in a fleet response. */
export interface RepartidorEnFlota {
  idUser: number;
  nombre: string;
  edad: number;
  idFlota: number;
}

/** Fleet as returned by GET /flota (with its relations). */
export interface Flota {
  id: number;
  nombre: string;
  vehiculos: VehiculoEnFlota[];
  repartidores: RepartidorEnFlota[];
}

/** Generic id/name reference used by the repartidor endpoints. */
export interface ReferenciaResumen {
  id: number;
  nombre: string;
}

/** Payload accepted by the create and update endpoints. */
export interface FlotaInput {
  nombre: string;
}

/** Response of POST, PUT and DELETE /flota. */
export interface FlotaResumen {
  id: number;
  nombre: string;
}

/** Delivery driver as returned by GET /repartidor. */
export interface RepartidorResumen {
  idUser: number;
  nombre: string;
  edad: number;
  flota: ReferenciaResumen;
  centros: ReferenciaResumen[];
}

/** Response of PUT /repartidor/:idUser. */
export interface RepartidorOutput {
  idUser: number;
  nombre: string;
  edad: number;
  idFlota: number;
}
