import { ReglaDeNegocioViolada } from '../../../shared/domain/DomainError.js';

export interface ReporteParams {
  id: number | null;
  fecha: Date;
  entregado: boolean;
  enTiempo: boolean;
  descripcion: string;
}

export class Reporte {
  private constructor(private readonly params: ReporteParams) {}

  static crear(entregado: boolean, enTiempo: boolean, descripcion: string): Reporte {
    if (!entregado && enTiempo) {
      throw new ReglaDeNegocioViolada('Un pedido no entregado no puede estar en tiempo.');
    }
    return new Reporte({
      id: null,
      fecha: new Date(),
      entregado,
      enTiempo,
      descripcion,
    });
  }

  static rehidratar(params: ReporteParams): Reporte {
    return new Reporte({ ...params });
  }

  get id(): number | null { return this.params.id; }
  get fecha(): Date { return this.params.fecha; }
  get entregado(): boolean { return this.params.entregado; }
  get enTiempo(): boolean { return this.params.enTiempo; }
  get descripcion(): string { return this.params.descripcion; }
}