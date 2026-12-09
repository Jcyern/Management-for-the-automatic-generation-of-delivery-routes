import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import type { ReporteOutput } from '../dto/ReporteDtos.js';
import { aReporteOutput } from '../mappers/ReporteMapper.js';

export class ListarReportesUseCase {
  constructor(private readonly repo: ReporteRepositoryPort) {}

  async execute(rol: string, idUser: number): Promise<ReporteOutput[]> {
    // Si es repartidor, solo ve los suyos. Si es coordinador, ve todos.
    const reportes = rol === 'REPARTIDOR'
      ? await this.repo.listarPorRepartidor(idUser)
      : await this.repo.listarPorCoordinador();
      
    return reportes.map(aReporteOutput);
  }
}