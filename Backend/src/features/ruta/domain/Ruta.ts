import type { RutaEstadoInfo } from './ruta.types.js';

/**
 * Entidad de dominio para las reglas del ciclo de vida de una ruta.
 * No contiene acceso a bases de datos ni lógica HTTP.
 */
export class Ruta {
  private constructor(private readonly info: RutaEstadoInfo) {}

  static desdeEstadoInfo(info: RutaEstadoInfo): Ruta {
    return new Ruta(info);
  }

  get id(): number {
    return this.info.id;
  }

  get estado(): string {
    return this.info.estado;
  }

  get idLogistico(): number {
    return this.info.idLogistico;
  }

  puedeAsignarse(): boolean {
    return this.estado === 'Pendiente' && !this.info.asignada;
  }

  puedeValidarse(): boolean {
    return this.estado === 'Pendiente' && !this.info.validada;
  }

  puedeIniciarse(idRepartidor: number): boolean {
    return (
      this.estado === 'Pendiente' &&
      this.info.validada?.aprobadoRechazado === true &&
      this.info.asignada?.idrepartidor === idRepartidor
    );
  }

  puedeTerminarse(idRepartidor: number): boolean {
    return (
      this.estado === 'En_Curso' &&
      this.info.realizada?.idRepartidor === idRepartidor
    );
  }

  puedeEliminarse(): boolean {
    return (
      (this.info.pedidosCount ?? 0) === 0 &&
      (this.info.paradasCount ?? 0) === 0 &&
      !this.info.asignada &&
      !this.info.validada
    );
  }

  fueCreadaPorOtroCoordinador(idUsuario: number): boolean {
    return this.idLogistico !== idUsuario;
  }
}
