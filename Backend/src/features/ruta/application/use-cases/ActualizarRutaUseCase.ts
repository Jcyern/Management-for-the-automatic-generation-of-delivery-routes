import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import type { PedidoGeneracion } from '../../domain/ruta.types.js';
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

    // Validar que si se actualizan pedidos, todos pertenezcan al mismo centro
    if (pedidosIds !== undefined && pedidosIds.length > 0) {
      const pedidos = await this.repo.buscarPedidosParaGeneracion(pedidosIds);
      if (pedidos.length !== pedidosIds.length) {
        const encontrados = new Set(pedidos.map((p) => p.id));
        const faltantes = pedidosIds.filter((pid) => !encontrados.has(pid));
        throw new BadRequestException(`Pedidos no encontrados: ${faltantes.join(', ')}.`);
      }

      const centros = [...new Set(pedidos.map((p) => p.idCentro))];
      if (centros.length !== 1) {
        throw new BadRequestException(
          'No se pueden mezclar pedidos de diferentes centros de distribución en una misma ruta.',
        );
      }
      // Verificar que el centro coincida con el centro original de la ruta
      // (opcional: podrías querer permitir cambiar el centro si todos los pedidos son del nuevo centro)
      // const centroActual = await this.repo.obtenerCentroDeRuta(id);
      // if (centroActual && centroActual !== centros[0]) {
      //   throw new BadRequestException('No se puede cambiar el centro de la ruta.');
      // }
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
