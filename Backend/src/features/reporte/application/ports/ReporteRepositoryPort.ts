import type { Reporte } from '../../domain/Reporte.js';

export const REPORTE_REPOSITORY = Symbol('REPORTE_REPOSITORY');

export interface ReporteRepositoryPort {
  guardar(reporte: Reporte, idRuta: number): Promise<Reporte>;
  buscarPorId(id: number): Promise<Reporte | null>;
  listarPorCoordinador(): Promise<Reporte[]>;
  listarPorRepartidor(idRepartidor: number): Promise<Reporte[]>;
}