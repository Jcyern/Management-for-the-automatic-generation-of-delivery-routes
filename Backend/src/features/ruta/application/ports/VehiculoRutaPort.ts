/** Datos del vehículo que el contexto Ruta necesita para planificar e iniciar. */
export interface DatosVehiculoRuta {
  id: number;
  capacidad: number;
  idFlota: number;
}

export const VEHICULO_RUTA_PORT = Symbol('VEHICULO_RUTA_PORT');

/**
 * Puerto outbound hacia los datos de vehículos y repartidores. Evita que Ruta
 * dependa del contexto Vehiculo o de Prisma directamente.
 */
export interface VehiculoRutaPort {
  obtenerVehiculo(id: number): Promise<DatosVehiculoRuta | null>;
  obtenerIdFlotaRepartidor(idRepartidor: number): Promise<number | null>;
}
