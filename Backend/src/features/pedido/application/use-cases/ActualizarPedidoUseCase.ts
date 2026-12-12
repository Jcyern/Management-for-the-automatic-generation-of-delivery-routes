import { ConflictException } from '@nestjs/common';
import {
  AccesoDenegado,
  RecursoNoEncontrado,
} from '../../../../shared/domain/DomainError.js';
import type { CambiosPedido } from '../../domain/Pedido.js';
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
import {
  normalizarTextoPedido,
  truncarAMinuto,
} from '../services/PedidoDuplicadoPolicy.js';
import { PedidoUbicacionPolicy } from '../services/PedidoUbicacionPolicy.js';

/**
 * Updates an order while keeping delivery timestamps under server control:
 * entering the delivered state stamps `fechaEntrega`, and leaving it clears
 * the timestamp.
 */
export class ActualizarPedidoUseCase {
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

    const destinatario =
      input.destinatario !== undefined
        ? normalizarTextoPedido(input.destinatario)
        : undefined;
    const direccion =
      input.direccion !== undefined
        ? normalizarTextoPedido(input.direccion)
        : undefined;
    const idCentro = input.idCentro ?? pedido.idCentro;
    const idZona = input.idZona ?? pedido.idZona;
    const tipoEntrega = input.tipoEntrega ?? pedido.tipoEntrega ?? 'paqueteria';
    const prioridad = input.prioridad ?? pedido.prioridad ?? 'baja';
    const fechaBase = input.fechaPrevista ?? pedido.fechaPrevista;
    const fechaPrevista = fechaBase ? truncarAMinuto(fechaBase) : null;

    const cambios: CambiosPedido = {
      ...(input.prioridad !== undefined ? { prioridad } : {}),
      ...(input.tipoEntrega !== undefined ? { tipoEntrega } : {}),
      ...(destinatario !== undefined ? { destinatario } : {}),
      ...(input.idCentro !== undefined ? { idCentro: input.idCentro } : {}),
      ...(input.idZona !== undefined ? { idZona: input.idZona } : {}),
      ...(input.idParada !== undefined ? { idParada: input.idParada } : {}),
      ...(input.idRuta !== undefined ? { idRuta: input.idRuta } : {}),
      ...(input.fechaPrevista !== undefined
        ? { fechaPrevista: truncarAMinuto(input.fechaPrevista) }
        : {}),
      ...(input.estado !== undefined ? { estado: input.estado } : {}),
    };

    if (fechaPrevista) {
      const duplicado = await this.repo.findDuplicate({
        idCentro,
        idZona,
        direccion: direccion ?? normalizarTextoPedido(pedido.direccion),
        destinatario:
          destinatario ?? normalizarTextoPedido(pedido.destinatario),
        tipoEntrega,
        prioridad,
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
      const coordenadas = await this.ubicacion.resolverObligatoria(direccion);
      cambios.direccion = direccion;
      cambios.coordenadas = coordenadas;
    }

    const actualizado = pedido.actualizar(cambios);
    return aPedidoOutput(await this.repo.guardar(actualizado));
  }
}
