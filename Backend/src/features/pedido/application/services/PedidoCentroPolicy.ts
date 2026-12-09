import {
  AccesoDenegado,
  ReglaDeNegocioViolada,
} from '../../../../shared/domain/DomainError.js';
import type { ContextoPedido } from '../dto/PedidoDtos.js';
import type { CentroPedidoPort } from '../ports/CentroPedidoPort.js';

/**
 * Geographic authorization policy for orders.
 *
 * A coordinator can only operate orders from centers where they are
 * authorized to create routes. Administrators can operate any center.
 * Additionally, every zone must belong to the order center.
 */
export class PedidoCentroPolicy {
  constructor(private readonly centros: CentroPedidoPort) {}

  async asegurarCreacion(
    idCentro: number,
    idZona: number,
    contexto: ContextoPedido,
  ): Promise<void> {
    await this.asegurarCentroAutorizado(idCentro, contexto);
    await this.asegurarZonaDelCentro(idZona, idCentro);
  }

  async asegurarActualizacion(
    actual: { idCentro: number; idZona: number },
    cambios: { idCentro?: number; idZona?: number },
    contexto: ContextoPedido,
  ): Promise<void> {
    await this.asegurarCentroAutorizado(actual.idCentro, contexto);

    if (cambios.idCentro !== undefined && cambios.idCentro !== actual.idCentro) {
      await this.asegurarCentroAutorizado(cambios.idCentro, contexto);
    }

    if (cambios.idCentro !== undefined || cambios.idZona !== undefined) {
      await this.asegurarZonaDelCentro(
        cambios.idZona ?? actual.idZona,
        cambios.idCentro ?? actual.idCentro,
      );
    }
  }

  private async asegurarCentroAutorizado(
    idCentro: number,
    contexto: ContextoPedido,
  ): Promise<void> {
    if (contexto.esAdmin) {
      return;
    }

    const autorizado = await this.centros.puedeCrearPedidos(
      idCentro,
      contexto.idCoordinador,
    );

    if (!autorizado) {
      throw new AccesoDenegado(
        'No tienes permisos para operar pedidos en este centro de distribución.',
      );
    }
  }

  private async asegurarZonaDelCentro(
    idZona: number,
    idCentro: number,
  ): Promise<void> {
    const pertenece = await this.centros.zonaPerteneceAlCentro(
      idZona,
      idCentro,
    );

    if (!pertenece) {
      throw new ReglaDeNegocioViolada(
        'La zona indicada no pertenece al centro de distribución.',
      );
    }
  }
}
