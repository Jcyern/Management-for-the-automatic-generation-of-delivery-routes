/** Person linked to a reschedule request. */
export interface ReprogramacionPersona {
  idUser: number;
  nombre: string;
}

/** Order data embedded in a reschedule request. */
export interface ReprogramacionPedido {
  id: number;
  destinatario: string;
  direccion: string;
  estado: string;
  fechaPrevista: string;
  idRuta: number | null;
  idParada: number | null;
  idCentro: number;
  idCoordinador: number;
  centro: {
    id: number;
    nombre: string;
  };
}

/** Reschedule request returned by the backend. */
export interface Reprogramacion {
  id: number;
  idCoordinador: number;
  idRepartidor: number;
  idPedido: number;
  idParada: number | null;
  fechaSolicitada: string;
  fechaResultado: string | null;
  fechaReprogramada: string | null;
  resultado: boolean | null;
  pedido: ReprogramacionPedido;
  repartidor: ReprogramacionPersona;
  coordinador: ReprogramacionPersona;
}

/** Payload accepted by the reschedule request creation endpoint. */
export interface CrearReprogramacionInput {
  idParada: number;
}

/** Payload accepted by the reschedule resolution endpoint. */
export interface ResolverReprogramacionInput {
  resultado: boolean;
  fechaReprogramada?: string;
}
