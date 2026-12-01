import type { ReporteQueryPort } from '../ports/ReporteQueryPort.js';

export class GenerarReportesAnaliticosUseCase {
  constructor(private readonly queryPort: ReporteQueryPort) {}

  async rutasPorCentro(idCentro: number) { return this.queryPort.rutasPorCentro(idCentro); }
  async pedidosMasGestionados(idCentro: number) { return this.queryPort.pedidosMasGestionados(idCentro); }
  async rutasValidadas(idSupervisor: number) { return this.queryPort.rutasValidadas(idSupervisor); }
  async desempenoRepartidor(idRepartidor: number) { return this.queryPort.desempenoRepartidor(idRepartidor); }
  async topIncumplimiento() { return this.queryPort.topIncumplimiento(); }
  async comparacionReprogramadores() { return this.queryPort.comparacionReprogramadores(); }
}