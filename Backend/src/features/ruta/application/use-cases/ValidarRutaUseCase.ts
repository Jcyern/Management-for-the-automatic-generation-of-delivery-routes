import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

/** Input required to register a supervisor validation for a route. */
export interface ValidarRutaInput {
  idRuta: number;
  idSupervisor: number;
  rol: string;
  fecha: Date;
  observaciones?: string | undefined;
  aprobadoRechazado: boolean;
}

/**
 * Registers the supervisor validation of a pending route after checking
 * center access and the one-validation-per-route rule.
 */
@Injectable()
export class ValidarRutaUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(input: ValidarRutaInput) {
    const ruta = await this.repo.findRutaParaValidacion(input.idRuta);
    if (!ruta) {
      throw new NotFoundException(`Ruta ${input.idRuta} no encontrada`);
    }

    await this.validarAccesoCentro(ruta, input.idSupervisor, input.rol);

    if (ruta.estado !== 'Pendiente') {
      throw new BadRequestException(
        'Solo se pueden validar rutas en estado Pendiente.',
      );
    }

    if (ruta.validada) {
      throw new BadRequestException('Esta ruta ya fue validada.');
    }

    return this.repo.createValidation({
      idRuta: input.idRuta,
      idSupervisor: input.idSupervisor,
      fecha: input.fecha,
      observaciones: input.observaciones ?? null,
      aprobadoRechazado: input.aprobadoRechazado,
    });
  }

  private async validarAccesoCentro(
    ruta: Awaited<ReturnType<RutaRepositoryPort['findRutaParaValidacion']>>,
    userId: number,
    rol: string,
  ): Promise<void> {
    if (!ruta || rol === RolEfectivo.ADMINISTRADOR) return;

    const autorizados = await this.repo.findCentrosAutorizados(userId, rol);
    const centros = this.centrosDeRuta(ruta);
    const autorizado = centros.some((centro) =>
      autorizados.includes(centro),
    );

    if (!autorizado) {
      throw new ForbiddenException(
        'No estás autorizado para operar rutas de este centro de distribución.',
      );
    }
  }

  private centrosDeRuta(
    ruta: NonNullable<
      Awaited<ReturnType<RutaRepositoryPort['findRutaParaValidacion']>>
    >,
  ): number[] {
    const centros = new Set<number>();
    for (const pedido of ruta.pedidos) centros.add(pedido.idCentro);
    for (const zona of ruta.zonasCubiertas) {
      for (const centro of zona.centros) centros.add(centro.id);
    }
    return [...centros];
  }
}
