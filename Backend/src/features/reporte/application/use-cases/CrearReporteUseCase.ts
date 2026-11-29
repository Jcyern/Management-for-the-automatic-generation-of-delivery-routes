import { Reporte } from '../../domain/Reporte.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';

export class CrearReporteUseCase {
  constructor(private readonly repo: ReporteRepositoryPort) {}

  async execute(idRuta: number, entregado: boolean, enTiempo: boolean, descripcion: string) {
    const reporte = Reporte.crear(entregado, enTiempo, descripcion);
    const guardado = await this.repo.guardar(reporte, idRuta);
    return { id: guardado.id, entregado: guardado.entregado, enTiempo: guardado.enTiempo };
  }
}