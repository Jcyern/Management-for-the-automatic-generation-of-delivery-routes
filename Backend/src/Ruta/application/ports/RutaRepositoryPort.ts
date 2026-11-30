import type {
  EstadoRuta,
  ParadaPlan,
  PedidoGeneracion,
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
}

export interface RutaRepositoryPort {
  // --- generación ---
  existeLogistico(id: number): Promise<boolean>;
  buscarPedidosParaGeneracion(ids: number[]): Promise<PedidoGeneracion[]>;
  buscarCentroCoords(idCentro: number): Promise<{ id: number; latitud: number | null; longitud: number | null } | null>;
  existeReporte(id: number): Promise<boolean>;
  rutaPorReporte(idReporte: number, excluirRutaId?: number): Promise<{ id: number } | null>;

  /** Transacción: crea ruta + paradas + relaciones y devuelve la ruta creada con includes. */
  crearRutaConParadas(data: CrearRutaData): Promise<RutaCreadaReadModel>;

  // --- lectura ---
  listar(): Promise<RutaResumenReadModel[]>;
  buscarPorId(id: number): Promise<RutaDetalleReadModel | null>;
  /** Lectura ligera para validaciones de reglas de estado/dependencias. */
  obtenerEstadoInfo(id: number): Promise<RutaEstadoInfo | null>;

  // --- actualización/eliminación ---
  actualizar(id: number, data: ActualizarRutaData): Promise<RutaDetalleReadModel>;
  eliminar(id: number): Promise<void>;

  // --- asignar/validar/iniciar/terminar ---
  repartidorTieneRutaEnCurso(idRepartidor: number): Promise<boolean>;
  crearAsignacion(input: { idRuta: number; idCoordinador: number; idRepartidor: number; fecha: Date }): Promise<unknown>;
  crearValidacion(input: { idRuta: number; idSupervisor: number; fecha: Date; observaciones: string | null; aprobadoRechazado: boolean }): Promise<unknown>;
  /** Transacción: crea Realizar y cambia ruta a En_Curso. */
  iniciarRuta(input: { idRuta: number; idRepartidor: number; idVehiculo: number }): Promise<RutaResumenReadModel>;
  terminarRuta(idRuta: number): Promise<RutaResumenReadModel>;

  // --- consultas por contexto ---
  usuarioAutorizadoEnCentro(idCentro: number, userId: number): Promise<boolean>;
  listarPorCentro(idCentro: number): Promise<RutaResumenReadModel[]>;
  listarMisRutas(idRepartidor: number): Promise<RutaDetalleReadModel[]>;
}