import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import { serializarSolicitudCambioRuta } from '../../domain/solicitudCambioRuta.js';
import type {
  RutaParaValidacion,
  RutaRepositoryPort,
  ValidacionRutaCreada,
} from '../ports/RutaRepositoryPort.js';
import type { SolicitarCambioRutaInput } from '../dto/RutaDtos.js';

/**
 * Registers a supervisor request asking the coordinator to review one or more
 * balance criteria of an existing route.
 *
 * The request reuses the existing `Validar` record: the route is marked as
 * rejected with a structured observation, so the coordinator receives the
 * existing rejection notification and can edit or regenerate the route.
 */
export class SolicitarCambioRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(
    idRuta: number,
    input: SolicitarCambioRutaInput,
    idSupervisor: number,
    rol: RolEfectivo,
  ): Promise<ValidacionRutaCreada> {
    const ruta = await this.repo.findRutaParaValidacion(idRuta);
    if (!ruta) {
      throw new NotFoundException(`Ruta ${idRuta} no encontrada`);
    }

    if (rol !== RolEfectivo.ADMINISTRADOR) {
      await this.validarAccesoCentro(ruta, idSupervisor, rol);
    }

    if (ruta.estado !== 'Pendiente') {
      throw new BadRequestException(
        'Solo se puede solicitar un ajuste de rutas en estado Pendiente.',
      );
    }

    if (ruta.validada?.aprobadoRechazado === true) {
      throw new BadRequestException(
        'La ruta ya fue aprobada; no se puede solicitar un ajuste.',
      );
    }

    if (ruta.validada && ruta.validada.idSupervisor !== idSupervisor) {
      throw new ForbiddenException(
        'Solo el supervisor que validó la ruta puede solicitar el ajuste.',
      );
    }

    if (
      !input.cambiarProporcion &&
      !input.cambiarCantidad &&
      !input.cambiarZonas
    ) {
      throw new BadRequestException(
        'Selecciona al menos un criterio de equilibrio para ajustar.',
      );
    }

    if (
      input.cambiarProporcion &&
      input.proporcionSugerida !== undefined &&
      (input.proporcionSugerida < 1 || input.proporcionSugerida > 100)
    ) {
      throw new BadRequestException(
        'La proporción sugerida debe estar entre 1 y 100.',
      );
    }

    if (
      input.cambiarCantidad &&
      input.cantidadSugerida !== undefined &&
      input.cantidadSugerida < 1
    ) {
      throw new BadRequestException(
        'La cantidad sugerida de pedidos debe ser mayor que cero.',
      );
    }

    const zonasSugeridas = input.cambiarZonas
      ? [...new Set(input.zonasSugeridasIds ?? [])]
      : [];

    if (zonasSugeridas.length > 0) {
      const existen = await this.repo.zonasExisten(zonasSugeridas);
      if (!existen) {
        throw new BadRequestException('Una o más zonas sugeridas no existen.');
      }
    }

    const observaciones = serializarSolicitudCambioRuta({
      cambiarProporcion: input.cambiarProporcion,
      cambiarCantidad: input.cambiarCantidad,
      cambiarZonas: input.cambiarZonas,
      proporcionSugerida: input.cambiarProporcion
        ? (input.proporcionSugerida ?? null)
        : null,
      cantidadSugerida: input.cambiarCantidad
        ? (input.cantidadSugerida ?? null)
        : null,
      zonasSugeridasIds: zonasSugeridas,
      observaciones: input.observaciones?.trim() || null,
    });

    return this.repo.guardarSolicitudCambioRuta({
      idRuta,
      idSupervisor,
      fecha: new Date(),
      observaciones,
    });
  }

  private async validarAccesoCentro(
    ruta: RutaParaValidacion,
    userId: number,
    rol: RolEfectivo,
  ): Promise<void> {
    const autorizados = await this.repo.findCentrosAutorizados(userId, rol);
    const centros = this.centrosDeRuta(ruta);
    const autorizado = centros.some((centro) => autorizados.includes(centro));

    if (!autorizado) {
      throw new ForbiddenException(
        'No estás autorizado para operar rutas de este centro de distribución.',
      );
    }
  }

  private centrosDeRuta(ruta: RutaParaValidacion): number[] {
    const centros = new Set<number>();
    for (const pedido of ruta.pedidos) centros.add(pedido.idCentro);
    for (const zona of ruta.zonasCubiertas) {
      for (const centro of zona.centros) centros.add(centro.id);
    }
    return [...centros];
  }
}
