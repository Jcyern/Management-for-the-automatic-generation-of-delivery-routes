import type { Reprogramacion } from '../../domain/Reprogramacion.js';
import type { ReprogramacionOutput } from '../dto/ReprogramacionDtos.js';

export function aReprogramacionOutput(r: Reprogramacion): ReprogramacionOutput {
  if (r.id === null) throw new Error('Reprogramación no persistida');
  return {
    id: r.id,
    idCoordinador: r.idCoordinador,
    idRepartidor: r.idRepartidor,
    idPedido: r.idPedido,
    idParada: r.idParada,
    fechaSolicitada: r.fechaSolicitada,
    fechaResultado: r.fechaResultado,
    fechaReprogramada: r.fechaReprogramada,
    resultado: r.resultado,
  };
}
