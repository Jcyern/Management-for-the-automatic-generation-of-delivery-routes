import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { RutaDetalleReadModel } from '../../domain/ruta.types.js';
import type { ActualizarRutaInput } from '../dto/RutaDtos.js';
import { aRutaDetalleOutput } from '../mappers/RutaResponseMapper.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

export class ActualizarRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(
    id: number,
    input: ActualizarRutaInput,
  ): Promise<RutaDetalleReadModel> {
    const ruta = await this.repo.buscarPorId(id);
    if (!ruta) throw new NotFoundException(`Ruta ${id} no encontrada`);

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
    });

    return aRutaDetalleOutput(actualizada);
  }
}
