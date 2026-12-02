import {
  AccesoDenegado,
  RecursoNoEncontrado,
} from '../../../../shared/domain/DomainError.js';
import { Reporte } from '../../domain/Reporte.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import type { RutaReportePort } from '../ports/RutaReportePort.js';

export class CrearReporteUseCase {
  constructor(
    private readonly repo: ReporteRepositoryPort,
    private readonly rutas: RutaReportePort,
  ) {}

  async execute(
    idRuta: number,
    idRepartidor: number,
    entregado: boolean,
    enTiempo: boolean,
    descripcion: string,
  ) {
    const ruta = await this.rutas.obtenerAsignacion(idRuta);
    if (!ruta) {
      throw new RecursoNoEncontrado('Ruta', idRuta);
    }
    if (ruta.idRepartidorAsignado !== idRepartidor) {
      throw new AccesoDenegado('La ruta no está asignada a ti.');
    }

    const reporte = Reporte.crear(entregado, enTiempo, descripcion);
    const guardado = await this.repo.guardar(reporte, idRuta);
    return { id: guardado.id, entregado: guardado.entregado, enTiempo: guardado.enTiempo };
  }
}
