import { ForbiddenException } from '@nestjs/common';
import type {
  ContextoReporte,
  ReporteFiltro,
  ReporteFiltroInput,
} from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';

/**
 * Restricts report filters to the centers the requesting user may access.
 *
 * Administrators keep the optional center filter. Supervisors are limited to
 * centers where they can validate routes. A null result means there is no
 * accessible center, so the report must be empty.
 *
 * @param repo Report repository used to resolve authorized centers.
 * @param filtro Requested report filters.
 * @param contexto Identity and scope of the requester.
 * @returns The resolved filter, or null when no center is accessible.
 */
export async function resolverFiltroReporte(
  repo: ReporteRepositoryPort,
  filtro: ReporteFiltroInput,
  contexto: ContextoReporte,
): Promise<ReporteFiltro | null> {
  const { idCentro, ...rest } = filtro;

  if (contexto.esAdmin) {
    return {
      ...rest,
      ...(idCentro !== undefined ? { idCentros: [idCentro] } : {}),
    };
  }

  const autorizados = await repo.findCentrosAutorizados(
    contexto.idUsuario,
  );

  if (idCentro !== undefined) {
    if (!autorizados.includes(idCentro)) {
      throw new ForbiddenException(
        'No estás autorizado para consultar reportes de este centro.',
      );
    }

    return { ...rest, idCentros: [idCentro] };
  }

  if (autorizados.length === 0) return null;

  return { ...rest, idCentros: autorizados };
}
