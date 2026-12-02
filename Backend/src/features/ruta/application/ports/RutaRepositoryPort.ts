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

/** Route data required before registering a supervisor validation. */
export interface RutaParaValidacion {
  id: number;
  estado: string;
  validada: { idSupervisor: number; aprobadoRechazado: boolean } | null;
  pedidos: Array<{ idCentro: number }>;
  zonasCubiertas: Array<{ centros: Array<{ id: number }> }>;
}

/** Data required to persist a supervisor validation. */
export interface CrearValidacionRutaInput {
  idRuta: number;
  idSupervisor: number;
  fecha: Date;
  observaciones: string | null;
  aprobadoRechazado: boolean;
}

/** Supervisor validation returned after persistence. */
export interface ValidacionRutaCreada {
  idRuta: number;
  idSupervisor: number;
  fecha: Date;
  observaciones: string | null;
  aprobadoRechazado: boolean;
  supervisor: unknown;
}

/** Persistence operations required by the route use cases. */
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
  findRutaParaValidacion(idRuta: number): Promise<RutaParaValidacion | null>;
  findCentrosAutorizados(userId: number, rol: string): Promise<number[]>;
  createValidation(
    data: CrearValidacionRutaInput,
  ): Promise<ValidacionRutaCreada>;
}
