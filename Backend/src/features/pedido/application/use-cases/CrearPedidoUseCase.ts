import { AccesoDenegado, UbicacionNoResuelta } from '../../../../shared/domain/DomainError.js';
import {
  Pedido,
  type CoordenadasPedido,
} from '../../domain/Pedido.js';
import type {
  ContextoPedido,
  CrearPedidoInput,
  PedidoOutput,
} from '../dto/PedidoDtos.js';
import { aPedidoOutput } from '../mappers/PedidoMapper.js';
import type { CentroPedidoPort } from '../ports/CentroPedidoPort.js';
import type { GeocodificacionPort } from '../ports/GeocodificacionPort.js';
import type { PedidoRepositoryPort } from '../ports/PedidoRepositoryPort.js';
import { calcularFechaPrevista } from '../services/PedidoFechaPrevistaPolicy.js';
import { PedidoCentroPolicy } from '../services/PedidoCentroPolicy.js';

/**
 * Creates an order after enforcing center scope and resolving its
 * expected delivery date from the priority when the client omits it.
 */
export class CrearPedidoUseCase {
  private readonly repo: PedidoRepositoryPort;
  private readonly geocodificacion: GeocodificacionPort;
  private readonly centros: PedidoCentroPolicy;
  private readonly now: () => Date;

  constructor(
    repo: PedidoRepositoryPort,
    geocodificacion: GeocodificacionPort,
    centros: CentroPedidoPort,
    now: () => Date = () => new Date(),
  ) {
    this.repo = repo;
    this.geocodificacion = geocodificacion;
    this.centros = new PedidoCentroPolicy(centros);
    this.now = now;
  }

  async execute(
    input: CrearPedidoInput,
    contexto: ContextoPedido,
  ): Promise<PedidoOutput> {
    if (contexto.esAdmin) {
      throw new AccesoDenegado(
        'Los administradores no pueden crear pedidos. Inicia sesión como coordinador.',
      );
    }

    await this.centros.asegurarCreacion(
      input.idCentro,
      input.idZona,
      contexto,
    );

    const now = this.now();
    const prioridad = input.prioridad ?? 'baja';
    const fechaPrevista =
      input.fechaPrevista ?? calcularFechaPrevista(prioridad, now);

    // Valida reglas de dominio antes de invocar al proveedor externo.
    const datos = {
      ...input,
      prioridad,
      fechaPrevista,
      idCoordinador: contexto.idCoordinador,
    };
    const base = Pedido.crear({ ...datos, coordenadas: null });
    const coordenadas = await this.resolverCoordenadas(base.direccion);

    const pedido = Pedido.crear({ ...datos, coordenadas });
    return aPedidoOutput(await this.repo.guardar(pedido));
  }

  private async resolverCoordenadas(
    direccion: string,
  ): Promise<CoordenadasPedido | null> {
    const coordenadas = await this.geocodificacion.geocodificar(direccion);

    if (!coordenadas && this.geocodificacion.modoEstricto) {
      throw new UbicacionNoResuelta(direccion);
    }

    return coordenadas;
  }
}
