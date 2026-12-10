import type {
  CriterioPlanificacion,
  EstadoEntrega,
  EstadoRuta,
} from '../../domain/ruta.types.js';

export interface GenerarRutaInput {
  pedidosIds: number[];
  idLogistico: number;
  idVehiculo: number;
  fechaRealizacion: string;
  idCentro?: number;
  criterio?: CriterioPlanificacion;
  idReporte?: number;
}

export interface ActualizarRutaInput {
  fechaRealizacion?: string;
  estado?: EstadoRuta;
  proporcionPedidosTipoEntrega?: number;
  cantidadTotalPedidos?: number;
  idReporte?: number;
  zonasIds?: number[];
  pedidosIds?: number[];
}

export interface AsignarRutaInput {
  idRepartidor: number;
  fecha: string;
}

export interface ValidarRutaInput {
  fecha: string;
  observaciones?: string;
  aprobadoRechazado: boolean;
}

export interface IniciarRutaInput {
  idVehiculo: number;
}

export interface RegistrarEntregaInput {
  estado: EstadoEntrega;
  fechaEntrega?: string;
  observacion?: string;
}

/** Supervisor request to review the balance criteria of a route. */
export interface SolicitarCambioRutaInput {
  cambiarProporcion: boolean;
  cambiarCantidad: boolean;
  cambiarZonas: boolean;
  proporcionSugerida?: number;
  cantidadSugerida?: number;
  zonasSugeridasIds?: number[];
  observaciones?: string;
}

export interface RutaEliminadaOutput {
  id: number;
}
