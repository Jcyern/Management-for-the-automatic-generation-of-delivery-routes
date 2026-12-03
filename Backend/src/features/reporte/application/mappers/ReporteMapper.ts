import type { Reporte } from '../../domain/Reporte.js';
import type { ReporteOutput } from '../dto/ReporteDtos.js';

export function aReporteOutput(r: Reporte): ReporteOutput {
  if (r.id === null) throw new Error('Reporte no persistido');
  return {
    id: r.id,
    fecha: r.fecha,
    entregado: r.entregado,
    enTiempo: r.enTiempo,
    descripcion: r.descripcion,
  };
}