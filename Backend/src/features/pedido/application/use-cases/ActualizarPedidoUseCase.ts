import { ConflictException } from '@nestjs/common';
import {
  AccesoDenegado,
  RecursoNoEncontrado,
  UbicacionNoResuelta,
} from '../../../../shared/domain/DomainError.js';
import type {
  CambiosPedido,
  CoordenadasPedido,
} from '../../domain/Pedido.js';
import { DUPLICATE_PEDIDO_MESSAGE } from '../../domain/PedidoMessages.js';
import type {
  ActualizarPedidoInput,
  ContextoPedido,
  PedidoOutput,
} from '../dto/PedidoDtos.js';
import { aPedidoOutput } from '../mappers/PedidoMapper.js';
import type { CentroPedidoPort } from '../ports/CentroPedidoPort.js';
import type { GeocodificacionPort } from '../ports/GeocodificacionPort.js';
import type { PedidoRepositoryPort } from '../ports/PedidoRepositoryPort.js';
import { PedidoCentroPolicy } from '../services/PedidoCentroPolicy.js';

/**
 * Updates an order while keeping delivery timestamps under server control:
 * entering the delivered state stamps `fechaEntrega`, and leaving it clears
 * the timestamp.
 */
export class ActualizarPedidoUseCase {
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
    id: number,
    input: ActualizarPedidoInput,
    contexto: ContextoPedido,
  ): Promise<PedidoOutput> {
    const pedido = await this.repo.buscarPorId(id);
    if (!pedido) {
      throw new RecursoNoEncontrado('Pedido', id);
    }

    if (!contexto.esAdmin && pedido.idCoordinador !== contexto.idCoordinador) {
      throw new AccesoDenegado(
        'Solo el coordinador que creó el pedido puede modificarlo.',
      );
    }

    await this.centros.asegurarActualizacion(
      { idCentro: pedido.idCentro, idZona: pedido.idZona },
      {
        ...(input.idCentro !== undefined ? { idCentro: input.idCentro } : {}),
        ...(input.idZona !== undefined ? { idZona: input.idZona } : {}),
      },
      contexto,
    );

    const destinatario = input.destinatario?.trim();
    const direccion = input.direccion?.trim();
    const idCentro = input.idCentro ?? pedido.idCentro;
    const idZona = input.idZona ?? pedido.idZona;
    const fechaPrevista = input.fechaPrevista ?? pedido.fechaPrevista;

    const cambios: CambiosPedido = {
      ...(input.prioridad !== undefined ? { prioridad: input.prioridad } : {}),
      ...(input.tipoEntrega !== undefined
        ? { tipoEntrega: input.tipoEntrega }
        : {}),
      ...(destinatario !== undefined ? { destinatario } : {}),
      ...(input.idCentro !== undefined ? { idCentro: input.idCentro } : {}),
      ...(input.idZona !== undefined ? { idZona: input.idZona } : {}),
      ...(input.idParada !== undefined ? { idParada: input.idParada } : {}),
      ...(input.idRuta !== undefined ? { idRuta: input.idRuta } : {}),
      ...(input.fechaPrevista !== undefined
        ? { fechaPrevista: input.fechaPrevista }
        : {}),
      ...(input.estado !== undefined ? { estado: input.estado } : {}),
    };

    if (fechaPrevista) {
      const duplicado = await this.repo.findDuplicate({
        idCentro,
        idZona,
        direccion: direccion ?? pedido.direccion,
        destinatario: destinatario ?? pedido.destinatario,
        fechaPrevista,
      });

      if (duplicado && duplicado.id !== id) {
        throw new ConflictException(DUPLICATE_PEDIDO_MESSAGE);
      }
    }

    if (input.estado !== undefined) {
      if (input.estado === 'entregado') {
        if (pedido.fechaEntrega === null) {
          cambios.fechaEntrega = this.now();
        }
      } else if (pedido.fechaEntrega !== null) {
        cambios.fechaEntrega = null;
      }
    }

    if (direccion !== undefined) {
      const coordenadas = await this.resolverCoordenadas(direccion);
      cambios.direccion = direccion;
      cambios.coordenadas = coordenadas;
    }

    const actualizado = pedido.actualizar(cambios);
    return aPedidoOutput(await this.repo.guardar(actualizado));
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
