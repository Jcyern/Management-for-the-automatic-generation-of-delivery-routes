import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import { Reprogramacion } from '../../../domain/Reprogramacion.js';
import type {
  ReprogramacionDetalleOutput,
  ReprogramacionFiltro,
} from '../../../application/dto/ReprogramacionDtos.js';
import type { ReprogramacionRepositoryPort } from '../../../application/ports/ReprogramacionRepositoryPort.js';

const REPROGRAMACION_DETALLE_INCLUDE = {
  pedido: {
    select: {
      id: true,
      destinatario: true,
      direccion: true,
      estado: true,
      fechaPrevista: true,
      idRuta: true,
      idCentro: true,
      idCoordinador: true,
      centro: { select: { id: true, nombre: true } },
    },
  },
  repartidor: { select: { idUser: true, nombre: true } },
  coordinador: { select: { idUser: true, nombre: true } },
} satisfies Prisma.ReprogramarInclude;

type ReprogramacionDetalleRow = Prisma.ReprogramarGetPayload<{
  include: typeof REPROGRAMACION_DETALLE_INCLUDE;
}>;

/** Prisma adapter for reschedule request persistence and reads. */
@Injectable()
export class PrismaReprogramacionRepository
  implements ReprogramacionRepositoryPort
{
  constructor(private readonly prisma: PrismaService) {}

  async guardar(r: Reprogramacion): Promise<Reprogramacion> {
    let row;
    if (r.id === null) {
      row = await this.prisma.reprogramar.create({
        data: {
          idCoordinador: r.idCoordinador,
          idRepartidor: r.idRepartidor,
          idPedido: r.idPedido,
          fechaSolicitada: r.fechaSolicitada,
          fechaResultado: r.fechaResultado,
          resultado: r.resultado,
        },
      });
    } else {
      row = await this.prisma.reprogramar.update({
        where: { id: r.id },
        data: {
          fechaResultado: r.fechaResultado,
          resultado: r.resultado,
        },
      });
    }
    return Reprogramacion.rehidratar({
      id: row.id,
      idCoordinador: row.idCoordinador,
      idRepartidor: row.idRepartidor,
      idPedido: row.idPedido,
      fechaSolicitada: row.fechaSolicitada,
      fechaResultado: row.fechaResultado,
      resultado: row.resultado,
    });
  }

  async buscarPorId(id: number): Promise<Reprogramacion | null> {
    const row = await this.prisma.reprogramar.findUnique({ where: { id } });
    if (!row) return null;
    return Reprogramacion.rehidratar({
      id: row.id,
      idCoordinador: row.idCoordinador,
      idRepartidor: row.idRepartidor,
      idPedido: row.idPedido,
      fechaSolicitada: row.fechaSolicitada,
      fechaResultado: row.fechaResultado,
      resultado: row.resultado,
    });
  }

  async listar(
    filtro: ReprogramacionFiltro,
  ): Promise<ReprogramacionDetalleOutput[]> {
    const where: Prisma.ReprogramarWhereInput = {
      ...(filtro.idRepartidor !== undefined
        ? { idRepartidor: filtro.idRepartidor }
        : {}),
      ...(filtro.idCoordinador !== undefined
        ? { idCoordinador: filtro.idCoordinador }
        : {}),
    };

    const rows = await this.prisma.reprogramar.findMany({
      where,
      include: REPROGRAMACION_DETALLE_INCLUDE,
      orderBy: { fechaSolicitada: 'desc' },
    });

    return rows.map((row) => this.aDetalle(row));
  }

  async buscarPedidoDeRepartidor(
    idPedido: number,
    idRepartidor: number,
  ): Promise<{ id: number; idCoordinador: number } | null> {
    return this.prisma.pedido.findFirst({
      where: {
        id: idPedido,
        ruta: {
          is: {
            asignada: {
              is: { idrepartidor: idRepartidor },
            },
          },
        },
      },
      select: { id: true, idCoordinador: true },
    });
  }

  private aDetalle(
    row: ReprogramacionDetalleRow,
  ): ReprogramacionDetalleOutput {
    return {
      id: row.id,
      idCoordinador: row.idCoordinador,
      idRepartidor: row.idRepartidor,
      idPedido: row.idPedido,
      fechaSolicitada: row.fechaSolicitada,
      fechaResultado: row.fechaResultado,
      resultado: row.resultado,
      pedido: row.pedido,
      repartidor: row.repartidor,
      coordinador: row.coordinador,
    };
  }
}
