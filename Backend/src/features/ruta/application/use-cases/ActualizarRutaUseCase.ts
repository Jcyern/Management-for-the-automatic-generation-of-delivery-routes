import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import type { RutaDetalleReadModel } from '../../domain/ruta.types.js';
import type { ActualizarRutaInput } from '../dto/RutaDtos.js';
import { aRutaDetalleOutput } from '../mappers/RutaResponseMapper.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

export class ActualizarRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(
    id: number,
    input: ActualizarRutaInput,
    userId: number,
    rol: RolEfectivo,
  ): Promise<RutaDetalleReadModel> {
    const info = await this.repo.obtenerEstadoInfo(id);
    if (!info) throw new NotFoundException(`Ruta ${id} no encontrada`);

    const esAdmin = rol === RolEfectivo.ADMINISTRADOR;
    const esSupervisorValidador =
      rol === RolEfectivo.SUPERVISOR && info.validada?.idSupervisor === userId;
    const esCoordinadorRechazado =
      rol === RolEfectivo.LOGISTICO &&
      info.idLogistico === userId &&
      info.validada?.aprobadoRechazado === false;

    if (!esAdmin && !esSupervisorValidador && !esCoordinadorRechazado) {
      throw new ForbiddenException(
        'Solo un administrador, el supervisor que validó la ruta o el coordinador creador de una ruta rechazada puede modificarla.',
      );
    }

    const { zonasIds, pedidosIds, fechaRealizacion, idReporte, ...data } = input;

    if (idReporte !== undefined) {
      const existeReporte = await this.repo.existeReporte(idReporte);
      if (!existeReporte) {
        throw new BadRequestException(`El reporte ${idReporte} no existe.`);
      }
      const rutaConReporte = await this.repo.rutaPorReporte(idReporte, id);
      if (rutaConReporte) {
        throw new BadRequestException(
          `El reporte ${idReporte} ya está asignado a la ruta ${rutaConReporte.id}.`,
        );
      }
    }

    const actualizada = await this.repo.actualizar(id, {
      ...data,
      ...(idReporte !== undefined ? { idReporte } : {}),
      ...(fechaRealizacion
        ? { fechaRealizacion: new Date(fechaRealizacion) }
        : {}),
      ...(zonasIds ? { zonasIds } : {}),
      ...(pedidosIds ? { pedidosIds } : {}),
      ...(esCoordinadorRechazado ? { reiniciarValidacion: true } : {}),
    });

    return aRutaDetalleOutput(actualizada);
  }
}
