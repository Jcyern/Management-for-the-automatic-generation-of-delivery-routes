import { ForbiddenException } from '@nestjs/common';
import type { RutaResumenReadModel } from '../../domain/ruta.types.js';
import { aRutaResumenOutput } from '../mappers/RutaResponseMapper.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

export class ListarRutasPorCentroUseCase {
  constructor(private readonly repo: RutaRepositoryPort) {}

  async execute(
    idCentro: number,
    userId: number,
  ): Promise<RutaResumenReadModel[]> {
    const autorizado = await this.repo.usuarioAutorizadoEnCentro(
      idCentro,
      userId,
    );
    if (!autorizado) {
      throw new ForbiddenException(
        'No estás autorizado para ver las rutas de este centro de distribución.',
      );
    }

    const rutas = await this.repo.listarPorCentro(idCentro);
    return rutas.map((ruta) =>
      aRutaResumenOutput({
        ...ruta,
        creadoPorOtroCoordinador: ruta.idLogistico !== userId,
      }),
    );
  }
}
