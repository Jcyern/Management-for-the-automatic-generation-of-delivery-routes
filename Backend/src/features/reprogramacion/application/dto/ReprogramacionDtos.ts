/** Persisted reschedule request fields returned to the HTTP adapter. */
export interface ReprogramacionOutput {
  id: number;
  idCoordinador: number;
  idRepartidor: number;
  idPedido: number;
  idParada: number | null;
  fechaSolicitada: Date;
  fechaResultado: Date | null;
  fechaReprogramada: Date | null;
  resultado: boolean | null;
}

/** Minimal person data embedded in a reschedule request. */
export interface ReprogramacionPersonaOutput {
  idUser: number;
  nombre: string;
}

/** Order data required to identify and display a reschedule request. */
export interface ReprogramacionPedidoOutput {
  id: number;
  destinatario: string;
  direccion: string;
  estado: string;
  fechaPrevista: Date;
  idRuta: number | null;
  idParada: number | null;
  idCentro: number;
  idCoordinador: number;
  centro: { id: number; nombre: string };
}

/** Reschedule request enriched with the related order and people. */
export interface ReprogramacionDetalleOutput extends ReprogramacionOutput {
  pedido: ReprogramacionPedidoOutput;
  repartidor: ReprogramacionPersonaOutput;
  coordinador: ReprogramacionPersonaOutput;
}

/** Optional scoping used to list reschedule requests by role. */
export interface ReprogramacionFiltro {
  idRepartidor?: number;
  idCoordinador?: number;
}
