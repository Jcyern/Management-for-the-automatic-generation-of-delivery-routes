export interface CrearReporteInput {
  idRuta: number;
  entregado: boolean;
  enTiempo: boolean;
  descripcion: string;
}

export interface ReporteOutput {
  id: number;
  fecha: Date;
  entregado: boolean;
  enTiempo: boolean;
  descripcion: string;
}