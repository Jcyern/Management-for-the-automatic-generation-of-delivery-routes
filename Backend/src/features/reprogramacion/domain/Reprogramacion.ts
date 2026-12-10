import { ReglaDeNegocioViolada } from '../../../shared/domain/DomainError.js';

export interface ReprogramacionParams {
  id: number | null;
  idCoordinador: number;
  idRepartidor: number;
  idPedido: number;
  idParada: number | null;
  fechaSolicitada: Date;
  fechaResultado: Date | null;
  fechaReprogramada: Date | null;
  resultado: boolean | null;
}

export class Reprogramacion {
  private constructor(private readonly params: ReprogramacionParams) {}

  static solicitar(
    idCoordinador: number,
    idRepartidor: number,
    idPedido: number,
    idParada: number | null = null,
  ): Reprogramacion {
    return new Reprogramacion({
      id: null,
      idCoordinador,
      idRepartidor,
      idPedido,
      idParada,
      fechaSolicitada: new Date(),
      fechaResultado: null,
      fechaReprogramada: null,
      resultado: null,
    });
  }

  static rehidratar(params: ReprogramacionParams): Reprogramacion {
    return new Reprogramacion({ ...params });
  }

  resolver(
    resultado: boolean,
    fechaReprogramada: Date | null = null,
  ): Reprogramacion {
    if (this.params.resultado !== null) {
      throw new ReglaDeNegocioViolada('Esta reprogramación ya fue resuelta.');
    }

    if (resultado && fechaReprogramada === null) {
      throw new ReglaDeNegocioViolada(
        'La fecha reprogramada es obligatoria al aprobar.',
      );
    }

    return new Reprogramacion({
      ...this.params,
      resultado,
      fechaResultado: new Date(),
      fechaReprogramada: resultado ? fechaReprogramada : null,
    });
  }

  get id(): number | null { return this.params.id; }
  get idCoordinador(): number { return this.params.idCoordinador; }
  get idRepartidor(): number { return this.params.idRepartidor; }
  get idPedido(): number { return this.params.idPedido; }
  get idParada(): number | null { return this.params.idParada; }
  get fechaSolicitada(): Date { return this.params.fechaSolicitada; }
  get fechaResultado(): Date | null { return this.params.fechaResultado; }
  get fechaReprogramada(): Date | null { return this.params.fechaReprogramada; }
  get resultado(): boolean | null { return this.params.resultado; }
}
