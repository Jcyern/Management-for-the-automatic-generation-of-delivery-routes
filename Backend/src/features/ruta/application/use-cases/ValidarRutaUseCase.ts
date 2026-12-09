import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import type { ValidarRutaInput } from '../dto/RutaDtos.js';
import type {
  RutaParaValidacion,
  RutaRepositoryPort,
} from '../ports/RutaRepositoryPort.js';

/**
 * Registers the supervisor validation of a pending route after checking
 * center access and the one-validation-per-route rule.
 */
export class ValidarRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(
    idRuta: number,
    input: ValidarRutaInput,
    idSupervisor: number,
    rol: RolEfectivo = RolEfectivo.SUPERVISOR,
  ): Promise<unknown> {
    const ruta = await this.repo.findRutaParaValidacion(idRuta);
    if (!ruta) {
      throw new NotFoundException(`Ruta ${idRuta} no encontrada`);
    }

    if (rol !== RolEfectivo.ADMINISTRADOR) {
      await this.validarAccesoCentro(ruta, idSupervisor, rol);
    }

    if (ruta.estado !== 'Pendiente') {
      throw new BadRequestException(
        'Solo se pueden validar rutas en estado Pendiente.',
      );
    }

    if (ruta.validada) {
      throw new BadRequestException('Esta ruta ya fue validada.');
    }

    return this.repo.crearValidacion({
      idRuta,
      idSupervisor,
      fecha: new Date(input.fecha),
      observaciones: input.observaciones ?? null,
      aprobadoRechazado: input.aprobadoRechazado,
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
