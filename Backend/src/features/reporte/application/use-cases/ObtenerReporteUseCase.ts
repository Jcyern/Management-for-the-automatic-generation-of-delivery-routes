import { RecursoNoEncontrado } from '../../../../shared/domain/DomainError.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import type { ReporteOutput } from '../dto/ReporteDtos.js';
import { aReporteOutput } from '../mappers/ReporteMapper.js';

export class ObtenerReporteUseCase {
  constructor(private readonly repo: ReporteRepositoryPort) {}

  async execute(id: number): Promise<ReporteOutput> {
    const reporte = await this.repo.buscarPorId(id);
    if (!reporte) throw new RecursoNoEncontrado('Reporte', id);
    return aReporteOutput(reporte);
  }
}