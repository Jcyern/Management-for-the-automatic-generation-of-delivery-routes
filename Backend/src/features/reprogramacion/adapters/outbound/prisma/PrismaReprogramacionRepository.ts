import { Injectable } from '@nestjs/common';
import {
  EstadoParada as PrismaEstadoParada,
  EstadoPedido as PrismaEstadoPedido,
  type Prisma,
} from '../../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import { Reprogramacion } from '../../../domain/Reprogramacion.js';
import type {
  ReprogramacionDetalleOutput,
  ReprogramacionFiltro,
} from '../../../application/dto/ReprogramacionDtos.js';
import type {
  CrearReprogramacionesData,
  ParadaParaReprogramar,
  ReprogramacionRepositoryPort,
} from '../../../application/ports/ReprogramacionRepositoryPort.js';

const REPROGRAMACION_DETALLE_INCLUDE = {
  pedido: {
    select: {
      id: true,
      destinatario: true,
      direccion: true,
      estado: true,
      fechaPrevista: true,
      idRuta: true,
      idParada: true,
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

type ReprogramarRow = {
  id: number;
  idCoordinador: number;
  idRepartidor: number;
  idPedido: number;
  idParada: number | null;
  fechaSolicitada: Date;
  fechaResultado: Date | null;
  fechaReprogramada: Date | null;
  resultado: boolean | null;
};

function aDominio(row: ReprogramarRow): Reprogramacion {
  return Reprogramacion.rehidratar({
    id: row.id,
    idCoordinador: row.idCoordinador,
    idRepartidor: row.idRepartidor,
    idPedido: row.idPedido,
    idParada: row.idParada,
    fechaSolicitada: row.fechaSolicitada,
    fechaResultado: row.fechaResultado,
    fechaReprogramada: row.fechaReprogramada,
    resultado: row.resultado,
  });
}

/** Prisma adapter for reschedule request persistence and reads. */
@Injectable()
export class PrismaReprogramacionRepository
  implements ReprogramacionRepositoryPort
{
  constructor(private readonly prisma: PrismaService) {}

  async guardar(r: Reprogramacion): Promise<Reprogramacion> {
    let row: ReprogramarRow;
    if (r.id === null) {
      row = await this.prisma.reprogramar.create({
        data: {
          idCoordinador: r.idCoordinador,
          idRepartidor: r.idRepartidor,
          idPedido: r.idPedido,
          idParada: r.idParada,
          fechaSolicitada: r.fechaSolicitada,
          fechaResultado: r.fechaResultado,
          fechaReprogramada: r.fechaReprogramada,
          resultado: r.resultado,
        },
      });
    } else {
      row = await this.prisma.reprogramar.update({
        where: { id: r.id },
        data: {
          fechaResultado: r.fechaResultado,
          fechaReprogramada: r.fechaReprogramada,
          resultado: r.resultado,
        },
      });
    }
    return aDominio(row);
  }

  async buscarPorId(id: number): Promise<Reprogramacion | null> {
    const row = await this.prisma.reprogramar.findUnique({ where: { id } });
    if (!row) return null;
    return aDominio(row);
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

  async buscarParadaParaReprogramar(
    idParada: number,
    idRepartidor: number,
  ): Promise<ParadaParaReprogramar | null> {
    const row = await this.prisma.parada.findFirst({
      where: {
        id: idParada,
        rutas: {
          some: {
            OR: [
              { asignada: { is: { idrepartidor: idRepartidor } } },
              { realizada: { is: { idRepartidor } } },
            ],
          },
        },
      },
      select: {
        id: true,
        estadoEjecucion: true,
        pedidoAsociados: { select: { id: true } },
        reprogramaciones: {
          where: { resultado: null },
          select: { id: true },
          take: 1,
        },
        rutas: {
          where: {
            OR: [
              { asignada: { is: { idrepartidor: idRepartidor } } },
              { realizada: { is: { idRepartidor } } },
            ],
          },
          select: { id: true, idLogistico: true },
        },
      },
    });

    if (!row || row.rutas.length === 0) return null;

    return {
      id: row.id,
      estadoEjecucion: row.estadoEjecucion,
      idRuta: row.rutas[0]!.id,
      idCoordinador: row.rutas[0]!.idLogistico,
      pedidos: row.pedidoAsociados.map((pedido) => pedido.id),
      solicitudPendiente: row.reprogramaciones.length > 0,
    };
  }

  async solicitarReprogramaciones(
    data: CrearReprogramacionesData,
  ): Promise<Reprogramacion[]> {
    const rows = await this.prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        const creadas: ReprogramarRow[] = [];

        for (const idPedido of data.pedidosIds) {
          creadas.push(
            await tx.reprogramar.create({
              data: {
                idCoordinador: data.idCoordinador,
                idRepartidor: data.idRepartidor,
                idPedido,
                idParada: data.idParada,
                fechaSolicitada: data.fechaSolicitada,
                fechaResultado: null,
                fechaReprogramada: null,
                resultado: null,
              },
            }),
          );
        }

        await tx.parada.update({
          where: { id: data.idParada },
          data: { estadoEjecucion: PrismaEstadoParada.Reprogramacion_Solicitada },
        });

        return creadas;
      },
    );

    return rows.map(aDominio);
  }

  async resolverPorParada(rep: Reprogramacion): Promise<Reprogramacion> {
    if (rep.id === null) {
      throw new Error('No se puede resolver una reprogramación sin id.');
    }

    const fechaResultado = rep.fechaResultado ?? new Date();

    const row = await this.prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        if (rep.idParada === null) {
          // Registros antiguos sin parada: solo se resuelve la fila.
          return tx.reprogramar.update({
            where: { id: rep.id! },
            data: {
              resultado: rep.resultado,
              fechaResultado,
              fechaReprogramada: rep.fechaReprogramada,
            },
          });
        }

        if (rep.resultado) {
          if (rep.fechaReprogramada === null) {
            throw new Error(
              'La fecha reprogramada es obligatoria al aprobar.',
            );
          }

          await tx.pedido.updateMany({
            where: { idParada: rep.idParada },
            data: {
              estado: PrismaEstadoPedido.Pendiente,
              idRuta: null,
              idParada: null,
              fechaPrevista: rep.fechaReprogramada,
              fechaEntrega: null,
            },
          });
          await tx.parada.update({
            where: { id: rep.idParada },
            data: { estadoEjecucion: PrismaEstadoParada.Reprogramada },
          });
        } else {
          await tx.pedido.updateMany({
            where: { idParada: rep.idParada },
            data: { estado: PrismaEstadoPedido.Fallido },
          });
          await tx.parada.update({
            where: { id: rep.idParada },
            data: { estadoEjecucion: PrismaEstadoParada.Fallida },
          });
        }

        await tx.reprogramar.updateMany({
          where: { idParada: rep.idParada, resultado: null },
          data: {
            resultado: rep.resultado,
            fechaResultado,
            fechaReprogramada: rep.fechaReprogramada,
          },
        });

        return tx.reprogramar.findUnique({ where: { id: rep.id! } });
      },
    );

    if (!row) throw new Error('Reprogramación no encontrada tras resolverla');
    return aDominio(row);
  }

  private aDetalle(
    row: ReprogramacionDetalleRow,
  ): ReprogramacionDetalleOutput {
    return {
      id: row.id,
      idCoordinador: row.idCoordinador,
      idRepartidor: row.idRepartidor,
      idPedido: row.idPedido,
      idParada: row.idParada,
      fechaSolicitada: row.fechaSolicitada,
      fechaResultado: row.fechaResultado,
      fechaReprogramada: row.fechaReprogramada,
      resultado: row.resultado,
      pedido: row.pedido,
      repartidor: row.repartidor,
      coordinador: row.coordinador,
    };
  }
}
