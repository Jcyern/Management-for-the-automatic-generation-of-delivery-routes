import {
  AccesoDenegado,
  RecursoNoEncontrado,
} from '../../../../shared/domain/DomainError.js';
import type { CentroQueryPort } from '../ports/CentroQueryPort.js';
import type {
  AsignacionesCentro,
  CentroRepositoryPort,
} from '../ports/CentroRepositoryPort.js';
import type { CentroOutput } from '../dto/CentroDtos.js';
import type { CentroZonaResumen } from '../models/CentroConZonas.js';
import { aCentroOutput } from '../mappers/CentroMapper.js';

export class ObtenerCentroUseCase {
  private readonly query: CentroQueryPort;
  private readonly repo: CentroRepositoryPort;

  constructor(query: CentroQueryPort, repo: CentroRepositoryPort) {
    this.query = query;
    this.repo = repo;
  }

  async execute(
    id: number,
    userId: number,
    esAdmin: boolean,
  ): Promise<CentroOutput> {
    const vista = await this.query.buscarPorIdConZonas(id);
    if (!vista) {
      throw new RecursoNoEncontrado('Centro', id);
    }

    if (!esAdmin && !(await this.repo.estaAutorizado(id, userId))) {
      throw new AccesoDenegado(
        'No estás autorizado para consultar este centro de distribución.',
      );
    }

    return aCentroOutput(vista);
  }

  /**
   * Returns the zones of an authorized center.
   *
   * @param id Center identifier.
   * @param userId Authenticated user identifier.
   * @param esAdmin Whether the user can bypass center assignment checks.
   * @returns The center zones in the existing response shape.
   */
  async executeZonas(
    id: number,
    userId: number,
    esAdmin: boolean,
  ): Promise<CentroZonaResumen[]> {
    const centro = await this.execute(id, userId, esAdmin);
    return centro.zonas;
  }

  /**
   * Returns the users assigned to an existing center.
   *
   * @param id Center identifier.
   * @returns Coordinators and drivers assigned to the center.
   */
  async executeAsignaciones(id: number): Promise<AsignacionesCentro> {
    const vista = await this.query.buscarPorIdConZonas(id);
    if (!vista) {
      throw new RecursoNoEncontrado('Centro', id);
    }

    return this.repo.obtenerAsignaciones(id);
  }
}
