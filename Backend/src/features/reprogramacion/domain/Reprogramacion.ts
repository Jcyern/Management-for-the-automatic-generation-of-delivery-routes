import { ReglaDeNegocioViolada } from '../../../shared/domain/DomainError.js';

export interface ReprogramacionParams {
  id: number | null;
  idCoordinador: number;
  idRepartidor: number;
  idPedido: number;
  fechaSolicitada: Date;
  fechaResultado: Date | null;
  resultado: boolean | null;
}

export class Reprogramacion {
  private constructor(private readonly params: ReprogramacionParams) {}

  static solicitar(idCoordinador: number, idRepartidor: number, idPedido: number): Reprogramacion {
    return new Reprogramacion({
      id: null,
      idCoordinador,
      idRepartidor,
      idPedido,
      fechaSolicitada: new Date(),
      fechaResultado: null,
      resultado: null,
    });
  }

  static rehidratar(params: ReprogramacionParams): Reprogramacion {
    return new Reprogramacion({ ...params });
  }

  resolver(resultado: boolean): Reprogramacion {
    if (this.params.resultado !== null) {
      throw new ReglaDeNegocioViolada('Esta reprogramación ya fue resuelta.');
    }
    return new Reprogramacion({
      ...this.params,
      resultado,
      fechaResultado: new Date(),
    });
  }

  get id(): number | null { return this.params.id; }
  get idCoordinador(): number { return this.params.idCoordinador; }
  get idRepartidor(): number { return this.params.idRepartidor; }
  get idPedido(): number { return this.params.idPedido; }
  get fechaSolicitada(): Date { return this.params.fechaSolicitada; }
  get fechaResultado(): Date | null { return this.params.fechaResultado; }
  get resultado(): boolean | null { return this.params.resultado; }
}