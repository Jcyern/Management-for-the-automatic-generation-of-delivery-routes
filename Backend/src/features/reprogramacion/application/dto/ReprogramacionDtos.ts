export interface ReprogramacionOutput {
  id: number;
  idCoordinador: number;
  idRepartidor: number;
  idPedido: number;
  fechaSolicitada: Date;
  fechaResultado: Date | null;
  resultado: boolean | null;
}