import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import { Ruta } from '../../domain/Ruta.js';
import type { RutaEliminadaOutput } from '../dto/RutaDtos.js';
import { aRutaEliminadaOutput } from '../mappers/RutaResponseMapper.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

export class EliminarRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(
    id: number,
    userId: number,
    rol: RolEfectivo,
  ): Promise<RutaEliminadaOutput> {
    const info = await this.repo.obtenerEstadoInfo(id);
    if (!info) throw new NotFoundException(`Ruta ${id} no encontrada`);

    const ruta = Ruta.desdeEstadoInfo(info);
    const esAdmin = rol === RolEfectivo.ADMINISTRADOR;
    const esSupervisorValidador =
      rol === RolEfectivo.SUPERVISOR && info.validada?.idSupervisor === userId;
    const esCoordinadorRechazado =
      rol === RolEfectivo.LOGISTICO &&
      info.idLogistico === userId &&
      info.validada?.aprobadoRechazado === false;

    if (!esAdmin && info.asignada) {
      throw new BadRequestException('No se puede eliminar una ruta asignada.');
    }

    if (!ruta.puedeEliminarse()) {
      throw new BadRequestException(
        'No se puede eliminar la ruta porque ya está en curso o terminada.',
      );
    }

    if (!esAdmin && !esSupervisorValidador && !esCoordinadorRechazado) {
      throw new ForbiddenException(
        'Solo un administrador, el supervisor que validó la ruta o el coordinador creador de una ruta rechazada puede eliminarla.',
      );
    }

    await this.repo.eliminar(id);
    return aRutaEliminadaOutput(id);
  }
}
