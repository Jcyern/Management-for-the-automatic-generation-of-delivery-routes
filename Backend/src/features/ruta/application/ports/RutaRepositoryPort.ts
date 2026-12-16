import type {
  EstadoRuta,
  ParadaParaEntrega,
  ParadaPlan,
  PedidoGeneracion,
  RegistrarEntregaData,
  RutaCreadaReadModel,
  RutaDetalleReadModel,
  RutaEstadoInfo,
  RutaResumenReadModel,
} from '../../domain/ruta.types.js';

export const RUTA_REPOSITORY = Symbol('RUTA_REPOSITORY');

export interface CrearRutaData {
  fechaRealizacion: Date;
  proporcionPedidosTipoEntrega: number;
  cantidadTotalPedidos: number;
  idLogistico: number;
  idVehiculo: number;
  idReporte?: number;
  zonasIds: number[];
  pedidosIds: number[];
  paradas: ParadaPlan[];
}

export interface ActualizarRutaData {
  fechaRealizacion?: Date;
  estado?: EstadoRuta;
  proporcionPedidosTipoEntrega?: number;
  cantidadTotalPedidos?: number;
  idReporte?: number;
  zonasIds?: number[];
  pedidosIds?: number[];
  /** Clears the previous supervisor validation after a coordinator edit. */
  reiniciarValidacion?: boolean;
}

/** Route data required before registering a supervisor validation. */
export interface RutaParaValidacion {
  id: number;
  estado: EstadoRuta;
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

/** Data required to persist a supervisor request to adjust a route. */
export interface GuardarSolicitudCambioRutaInput {
  idRuta: number;
  idSupervisor: number;
  fecha: Date;
  observaciones: string;
}

export interface RutaRepositoryPort {
  // --- generación ---
  existeLogistico(id: number): Promise<boolean>;
  buscarPedidosParaGeneracion(ids: number[]): Promise<PedidoGeneracion[]>;
  buscarCentroCoords(
    idCentro: number,
  ): Promise<{ id: number; latitud: number | null; longitud: number | null } | null>;
  existeReporte(id: number): Promise<boolean>;
  rutaPorReporte(
    idReporte: number,
    excluirRutaId?: number,
  ): Promise<{ id: number } | null>;

  /** Transacción: crea ruta + paradas + relaciones y devuelve la ruta creada. */
  crearRutaConParadas(data: CrearRutaData): Promise<RutaCreadaReadModel>;

  // --- lectura ---
  listar(): Promise<RutaResumenReadModel[]>;
  buscarPorId(id: number): Promise<RutaDetalleReadModel | null>;
  obtenerEstadoInfo(id: number): Promise<RutaEstadoInfo | null>;

  // --- actualización/eliminación ---
  actualizar(id: number, data: ActualizarRutaData): Promise<RutaDetalleReadModel>;
  eliminar(id: number): Promise<void>;

  // --- asignar/validar/iniciar/terminar ---
  repartidorTieneRutaActiva(idRepartidor: number): Promise<boolean>;
  crearAsignacion(input: {
    idRuta: number;
    idCoordinador: number;
    idRepartidor: number;
    fecha: Date;
  }): Promise<unknown>;
  findRutaParaValidacion(idRuta: number): Promise<RutaParaValidacion | null>;
  findCentrosAutorizados(userId: number, rol: string): Promise<number[]>;
  /** Checks that every zone id exists before it is suggested or applied. */
  zonasExisten(ids: number[]): Promise<boolean>;
  crearValidacion(
    input: CrearValidacionRutaInput,
  ): Promise<ValidacionRutaCreada>;
  /** Transacción: crea Realizar y cambia ruta a En_Curso. */
  iniciarRuta(input: {
    idRuta: number;
    idRepartidor: number;
    idVehiculo: number;
  }): Promise<RutaResumenReadModel>;
  terminarRuta(idRuta: number): Promise<RutaResumenReadModel>;
  obtenerParadaParaEntrega(
    idRuta: number,
    idParada: number,
  ): Promise<ParadaParaEntrega | null>;
  registrarEntrega(data: RegistrarEntregaData): Promise<RutaDetalleReadModel>;

  // --- solicitudes de cambio de supervisión ---
  guardarSolicitudCambioRuta(
    input: GuardarSolicitudCambioRutaInput,
  ): Promise<ValidacionRutaCreada>;

  // --- consultas por contexto ---
  usuarioAutorizadoEnCentro(idCentro: number, userId: number): Promise<boolean>;
  listarPorCentro(idCentro: number): Promise<RutaResumenReadModel[]>;
  listarMisRutas(idRepartidor: number): Promise<RutaDetalleReadModel[]>;
  obtenerCentroDeRuta(idRuta: number): Promise<number | null>;
}
