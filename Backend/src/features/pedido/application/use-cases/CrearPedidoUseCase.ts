import { ConflictException } from '@nestjs/common';
import { AccesoDenegado } from '../../../../shared/domain/DomainError.js';
import { Pedido } from '../../domain/Pedido.js';
import { DUPLICATE_PEDIDO_MESSAGE } from '../../domain/PedidoMessages.js';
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
import {
  normalizarTextoPedido,
  truncarAMinuto,
} from '../services/PedidoDuplicadoPolicy.js';
import { PedidoCentroPolicy } from '../services/PedidoCentroPolicy.js';
import { PedidoUbicacionPolicy } from '../services/PedidoUbicacionPolicy.js';

/**
 * Creates an order after enforcing center scope and resolving its
 * expected delivery date from the priority when the client omits it.
 */
export class CrearPedidoUseCase {
  private readonly repo: PedidoRepositoryPort;
  private readonly ubicacion: PedidoUbicacionPolicy;
  private readonly centros: PedidoCentroPolicy;
  private readonly now: () => Date;

  constructor(
    repo: PedidoRepositoryPort,
    geocodificacion: GeocodificacionPort,
    centros: CentroPedidoPort,
    now: () => Date = () => new Date(),
  ) {
    this.repo = repo;
    this.ubicacion = new PedidoUbicacionPolicy(geocodificacion);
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

    await this.centros.asegurarCreacion(input.idCentro, input.idZona, contexto);

    const now = this.now();
    const prioridad = input.prioridad ?? 'baja';
    const tipoEntrega = input.tipoEntrega ?? 'paqueteria';
    const fechaPrevista = truncarAMinuto(
      input.fechaPrevista ?? calcularFechaPrevista(prioridad, now),
    );
    const destinatario = normalizarTextoPedido(input.destinatario);
    const direccion = normalizarTextoPedido(input.direccion);

    const datos = {
      ...input,
      destinatario,
      direccion,
      prioridad,
      tipoEntrega,
      fechaPrevista,
      idCoordinador: contexto.idCoordinador,
    };
    const base = Pedido.crear({ ...datos, coordenadas: null });

    const duplicado = await this.repo.findDuplicate({
      idCentro: datos.idCentro,
      idZona: datos.idZona,
      direccion,
      destinatario,
      tipoEntrega,
      prioridad,
      fechaPrevista,
    });
    if (duplicado) {
      throw new ConflictException(DUPLICATE_PEDIDO_MESSAGE);
    }

    const coordenadas = await this.ubicacion.resolverObligatoria(
      base.direccion,
    );
    const pedido = Pedido.crear({ ...datos, coordenadas });
    return aPedidoOutput(await this.repo.guardar(pedido));
  }
}
