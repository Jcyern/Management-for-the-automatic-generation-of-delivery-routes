import { Injectable } from '@nestjs/common';
import {
  EstadoRuta as PrismaEstadoRuta,
  type Prisma,
} from '../../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import type {
  ActualizarRutaData,
  CrearRutaData,
  RutaRepositoryPort,
} from '../../../application/ports/RutaRepositoryPort.js';
import type {
  EstadoRuta,
  PedidoGeneracion,
  RutaCreadaReadModel,
  RutaDetalleReadModel,
  RutaEstadoInfo,
  RutaResumenReadModel,
} from '../../../domain/ruta.types.js';

const RUTA_RESUMEN_INCLUDE = {
  logistico: true,
  zonasCubiertas: true,
  asignada: true,
  validada: true,
} satisfies Prisma.RutaInclude;

const RUTA_DETALLE_INCLUDE = {
  logistico: true,
  zonasCubiertas: true,
  pedidos: true,
  paradas: { orderBy: { orden: 'asc' }, include: { pedidoAsociados: true } },
  asignada: true,
  validada: true,
  realizada: true,
} satisfies Prisma.RutaInclude;

type RutaResumenRow = Prisma.RutaGetPayload<{
  include: typeof RUTA_RESUMEN_INCLUDE;
}>;
type RutaDetalleRow = Prisma.RutaGetPayload<{
  include: typeof RUTA_DETALLE_INCLUDE;
}>;
type RutaMisRutasRow = Prisma.RutaGetPayload<{
  include: {
    paradas: { orderBy: { orden: 'asc' } };
    pedidos: true;
    validada: true;
    realizada: true;
  };
}>;

@Injectable()
export class PrismaRutaRepository implements RutaRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async existeLogistico(id: number): Promise<boolean> {
    const row = await this.prisma.logistico.findUnique({
      where: { id },
      select: { id: true },
    });
    return row !== null;
  }

  async buscarPedidosParaGeneracion(ids: number[]): Promise<PedidoGeneracion[]> {
    const rows = await this.prisma.pedido.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        idZona: true,
        idCentro: true,
        idRuta: true,
        tipoEntrega: true,
        latitud: true,
        longitud: true,
      },
    });
    return rows.map((r) => ({
      id: r.id,
      idZona: r.idZona,
      idCentro: r.idCentro,
      idRuta: r.idRuta,
      tipoEntrega: r.tipoEntrega,
      latitud: r.latitud,
      longitud: r.longitud,
    }));
  }

  async buscarCentroCoords(idCentro: number) {
    const row = await this.prisma.centroDeDistribucion.findUnique({
      where: { id: idCentro },
      select: { id: true, latitud: true, longitud: true },
    });
    return row
      ? { id: row.id, latitud: row.latitud, longitud: row.longitud }
      : null;
  }

  async existeReporte(id: number): Promise<boolean> {
    const row = await this.prisma.reporte.findUnique({
      where: { id },
      select: { id: true },
    });
    return row !== null;
  }

  async rutaPorReporte(idReporte: number, excluirRutaId?: number) {
    const row = await this.prisma.ruta.findFirst({
      where: {
        idReporte,
        ...(excluirRutaId !== undefined
          ? { NOT: { id: excluirRutaId } }
          : {}),
      },
      select: { id: true },
    });
    return row ? { id: row.id } : null;
  }

  async crearRutaConParadas(
    data: CrearRutaData,
  ): Promise<RutaCreadaReadModel> {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const ruta = await tx.ruta.create({
        data: {
          fechaRealizacion: data.fechaRealizacion,
          proporcionPedidosTipoEntrega: data.proporcionPedidosTipoEntrega,
          cantidadTotalPedidos: data.cantidadTotalPedidos,
          idLogistico: data.idLogistico,
          ...(data.idReporte !== undefined ? { idReporte: data.idReporte } : {}),
          zonasCubiertas: {
            connect: data.zonasIds.map((id: number) => ({ id })),
          },
          pedidos: {
            connect: data.pedidosIds.map((id: number) => ({ id })),
          },
        },
      });

      for (const parada of data.paradas) {
        await tx.parada.create({
          data: {
            orden: parada.orden,
            distanciaDesdeAnteriorKm: parada.distanciaDesdeAnteriorKm,
            tiempoEstimadoMin: parada.tiempoEstimadoMin,
            pedidoAsociados: { connect: { id: parada.pedidoId } },
            rutas: { connect: { id: ruta.id } },
          },
        });
      }

      const row = await tx.ruta.findUnique({
        where: { id: ruta.id },
        include: RUTA_DETALLE_INCLUDE,
      });
      return this.aRutaCreada(row);
    });
  }

  async listar(): Promise<RutaResumenReadModel[]> {
    const rows = await this.prisma.ruta.findMany({
      include: RUTA_RESUMEN_INCLUDE,
      orderBy: { id: 'asc' },
    });
    return rows.map((r: RutaResumenRow) => this.aRutaResumen(r));
  }

  async buscarPorId(id: number): Promise<RutaDetalleReadModel | null> {
    const row = await this.prisma.ruta.findUnique({
      where: { id },
      include: RUTA_DETALLE_INCLUDE,
    });
    return row ? this.aRutaDetalle(row) : null;
  }

  async obtenerEstadoInfo(id: number): Promise<RutaEstadoInfo | null> {
    const row = await this.prisma.ruta.findUnique({
      where: { id },
      select: {
        id: true,
        estado: true,
        idLogistico: true,
        asignada: { select: { idrepartidor: true } },
        validada: { select: { aprobadoRechazado: true } },
        realizada: { select: { idRepartidor: true } },
        _count: { select: { pedidos: true, paradas: true } },
      },
    });
    if (!row) return null;
    return {
      id: row.id,
      estado: row.estado as EstadoRuta,
      idLogistico: row.idLogistico,
      asignada: row.asignada
        ? { idrepartidor: row.asignada.idrepartidor }
        : null,
      validada: row.validada
        ? { aprobadoRechazado: row.validada.aprobadoRechazado }
        : null,
      realizada: row.realizada
        ? { idRepartidor: row.realizada.idRepartidor }
        : null,
      pedidosCount: row._count.pedidos,
      paradasCount: row._count.paradas,
    };
  }

  async actualizar(
    id: number,
    data: ActualizarRutaData,
  ): Promise<RutaDetalleReadModel> {
    const updateData: Prisma.RutaUpdateInput = {};

    if (data.estado !== undefined) updateData.estado = data.estado;
    if (data.fechaRealizacion !== undefined) {
      updateData.fechaRealizacion = data.fechaRealizacion;
    }
    if (data.proporcionPedidosTipoEntrega !== undefined) {
      updateData.proporcionPedidosTipoEntrega =
        data.proporcionPedidosTipoEntrega;
    }
    if (data.cantidadTotalPedidos !== undefined) {
      updateData.cantidadTotalPedidos = data.cantidadTotalPedidos;
    }
    if (data.idReporte !== undefined) {
      updateData.reporte = { connect: { id: data.idReporte } };
    }
    if (data.zonasIds !== undefined) {
      updateData.zonasCubiertas = {
        set: data.zonasIds.map((zid: number) => ({ id: zid })),
      };
    }
    if (data.pedidosIds !== undefined) {
      updateData.pedidos = {
        set: data.pedidosIds.map((pid: number) => ({ id: pid })),
      };
    }

    const row: RutaDetalleRow = await this.prisma.ruta.update({
      where: { id },
      data: updateData,
      include: RUTA_DETALLE_INCLUDE,
    });
    return this.aRutaDetalle(row);
  }

  async eliminar(id: number): Promise<void> {
    await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.asignar.deleteMany({ where: { idRuta: id } });
      await tx.validar.deleteMany({ where: { idRuta: id } });
      await tx.realizar.deleteMany({ where: { idRuta: id } });
      await tx.pedido.updateMany({ where: { idRuta: id }, data: { idRuta: null } });
      await tx.parada.deleteMany({
        where: { rutas: { some: { id: id } } },
      });
      await tx.ruta.delete({ where: { id } });
    });
  }

  async repartidorTieneRutaActiva(idRepartidor: number): Promise<boolean> {
    const row = await this.prisma.asignar.findFirst({
      where: {
        idrepartidor: idRepartidor,
        ruta: {
          estado: {
            in: [PrismaEstadoRuta.Pendiente, PrismaEstadoRuta.En_Curso],
          },
        },
      },
      select: { idRuta: true },
    });
    return row !== null;
  }

  async crearAsignacion(input: {
    idRuta: number;
    idCoordinador: number;
    idRepartidor: number;
    fecha: Date;
  }) {
    return this.prisma.asignar.create({
      data: {
        idRuta: input.idRuta,
        idcoordinador: input.idCoordinador,
        idrepartidor: input.idRepartidor,
        fecha: input.fecha,
      },
      include: { repartidor: true, coordinador: true },
    });
  }

  async crearValidacion(input: {
    idRuta: number;
    idSupervisor: number;
    fecha: Date;
    observaciones: string | null;
    aprobadoRechazado: boolean;
  }) {
    return this.prisma.validar.create({
      data: {
        idRuta: input.idRuta,
        idSupervisor: input.idSupervisor,
        fecha: input.fecha,
        observaciones: input.observaciones,
        aprobadoRechazado: input.aprobadoRechazado,
      },
      include: { supervisor: true },
    });
  }

  async iniciarRuta(input: {
    idRuta: number;
    idRepartidor: number;
    idVehiculo: number;
  }): Promise<RutaResumenReadModel> {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.realizar.create({
        data: {
          idRuta: input.idRuta,
          idRepartidor: input.idRepartidor,
          idVehiculo: input.idVehiculo,
        },
      });
      const row = await tx.ruta.update({
        where: { id: input.idRuta },
        data: { estado: 'En_Curso' },
        include: RUTA_RESUMEN_INCLUDE,
      });
      return this.aRutaResumen(row);
    });
  }

  async terminarRuta(idRuta: number): Promise<RutaResumenReadModel> {
    const row = await this.prisma.ruta.update({
      where: { id: idRuta },
      data: { estado: 'Terminada' },
      include: RUTA_RESUMEN_INCLUDE,
    });
    return this.aRutaResumen(row);
  }

  async usuarioAutorizadoEnCentro(
    idCentro: number,
    userId: number,
  ): Promise<boolean> {
    const row = await this.prisma.centroDeDistribucion.findFirst({
      where: {
        id: idCentro,
        OR: [
          { coordinadorCrearRutas: { some: { idUser: userId } } },
          { coordinadorValidadRutas: { some: { idUser: userId } } },
        ],
      },
      select: { id: true },
    });
    return row !== null;
  }

  async listarPorCentro(idCentro: number): Promise<RutaResumenReadModel[]> {
    const rows = await this.prisma.ruta.findMany({
      where: {
        logistico: {
          coordinador: { centrosCrearRuta: { some: { id: idCentro } } },
        },
      },
      include: RUTA_RESUMEN_INCLUDE,
    });
    return rows.map((r: RutaResumenRow) => this.aRutaResumen(r));
  }

  async listarMisRutas(idRepartidor: number): Promise<RutaDetalleReadModel[]> {
    const rows = await this.prisma.ruta.findMany({
      where: {
        OR: [
          { asignada: { idrepartidor: idRepartidor } },
          { realizada: { idRepartidor: idRepartidor } },
        ],
      },
      include: {
        paradas: { orderBy: { orden: 'asc' } },
        pedidos: true,
        validada: true,
        realizada: true,
      },
    });
    return rows.map((r: RutaMisRutasRow) => this.aRutaDetalle(r));
  }

  private aRutaResumen(
    row: RutaResumenRow | RutaDetalleRow | RutaMisRutasRow,
  ): RutaResumenReadModel {
    return {
      id: row.id,
      estado: row.estado as EstadoRuta,
      fechaRealizacion: row.fechaRealizacion,
      proporcionPedidosTipoEntrega: row.proporcionPedidosTipoEntrega,
      cantidadTotalPedidos: row.cantidadTotalPedidos,
      idLogistico: row.idLogistico,
      idReporte: row.idReporte ?? null,
      ...('logistico' in row && row.logistico !== undefined
        ? { logistico: row.logistico }
        : {}),
      ...('zonasCubiertas' in row && row.zonasCubiertas !== undefined
        ? { zonasCubiertas: row.zonasCubiertas }
        : {}),
      ...('asignada' in row && row.asignada !== undefined
        ? { asignada: row.asignada }
        : {}),
      ...('validada' in row && row.validada !== undefined
        ? { validada: row.validada }
        : {}),
    };
  }

  private aRutaDetalle(
    row: RutaDetalleRow | RutaMisRutasRow,
  ): RutaDetalleReadModel {
    return {
      ...this.aRutaResumen(row),
      ...('pedidos' in row && row.pedidos !== undefined
        ? { pedidos: row.pedidos }
        : {}),
      ...('paradas' in row && row.paradas !== undefined
        ? { paradas: row.paradas }
        : {}),
      ...('realizada' in row && row.realizada !== undefined
        ? { realizada: row.realizada }
        : {}),
    };
  }

  private aRutaCreada(row: RutaDetalleRow | null): RutaCreadaReadModel {
    if (!row) throw new Error('Ruta creada no encontrada tras la transacción');
    return {
      id: row.id,
      estado: row.estado as EstadoRuta,
      fechaRealizacion: row.fechaRealizacion,
      proporcionPedidosTipoEntrega: row.proporcionPedidosTipoEntrega,
      cantidadTotalPedidos: row.cantidadTotalPedidos,
      idLogistico: row.idLogistico,
      idReporte: row.idReporte ?? null,
      logistico: row.logistico,
      zonasCubiertas: row.zonasCubiertas,
      pedidos: row.pedidos,
      paradas: row.paradas,
    };
  }
}
