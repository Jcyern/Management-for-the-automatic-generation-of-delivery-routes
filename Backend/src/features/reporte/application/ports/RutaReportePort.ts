/** Datos mínimos de la ruta que el contexto Reporte necesita validar. */
export interface DatosAsignacionRuta {
  id: number;
  idRepartidorAsignado: number | null;
}

export const RUTA_REPORTE_PORT = Symbol('RUTA_REPORTE_PORT');

/** Consulta la asignación de una ruta sin acoplar Reporte al contexto Ruta. */
export interface RutaReportePort {
  obtenerAsignacion(idRuta: number): Promise<DatosAsignacionRuta | null>;
}
