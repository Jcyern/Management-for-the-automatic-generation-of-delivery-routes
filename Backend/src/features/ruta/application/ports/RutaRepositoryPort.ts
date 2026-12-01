export const RUTA_REPOSITORY = Symbol('RUTA_REPOSITORY');

/** Assignment data shared between the use case and its persistence adapter. */
export interface AsignacionRuta {
  idRuta: number;
  idcoordinador: number;
  idrepartidor: number;
  fecha: Date;
}

/** Data required to persist a route assignment. */
export interface CrearAsignacionRutaInput {
  idRuta: number;
  idcoordinador: number;
  idrepartidor: number;
  fecha: Date;
}

/** Persistence operations required by the route-assignment use case. */
export interface RutaRepositoryPort {
  findAssignment(
    idRuta: number,
    idRepartidor: number,
  ): Promise<AsignacionRuta | null>;
  findActiveAssignmentByDriver(
    idRepartidor: number,
  ): Promise<AsignacionRuta | null>;
  createAssignment(
    data: CrearAsignacionRutaInput,
  ): Promise<AsignacionRuta>;
}
