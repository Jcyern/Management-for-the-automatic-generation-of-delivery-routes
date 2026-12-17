import { Injectable } from '@nestjs/common';
import {
  EstadoParada as PrismaEstadoParada,
  EstadoPedido as PrismaEstadoPedido,
  EstadoRuta as PrismaEstadoRuta,
  type Prisma,
} from '../../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import type {
  ActualizarRutaData,
  CrearRutaData,
  CrearValidacionRutaInput,
  GuardarSolicitudCambioRutaInput,
  RutaParaValidacion,
  RutaRepositoryPort,
  ValidacionRutaCreada,
} from '../../../application/ports/RutaRepositoryPort.js';
import type {
  EstadoParada,
  EstadoRuta,
  ParadaParaEntrega,
  PedidoGeneracion,
  RegistrarEntregaData,
  RutaCreadaReadModel,
  RutaDetalleReadModel,
  RutaEstadoInfo,
  RutaResumenReadModel,
} from '../../../domain/ruta.types.js';

const RUTA_RESUMEN_INCLUDE = {
  logistico: true,
  vehiculoProgramado: { select: { id: true, capacidad: true, flotaID: true } },
  zonasCubiertas: {
    include: { centros: { select: { id: true, nombre: true } } },
  },
  pedidos: { select: { id: true, idCentro: true } },
  asignada: true,
  validada: true,
} satisfies Prisma.RutaInclude;

const RUTA_DETALLE_INCLUDE = {
  logistico: true,
  vehiculoProgramado: { select: { id: true, capacidad: true, flotaID: true } },
  zonasCubiertas: {
    include: {
      centros: {
        select: { id: true, nombre: true, latitud: true, longitud: true },
      },
    },
  },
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
    logistico: true;
    vehiculoProgramado: {
      select: { id: true; capacidad: true; flotaID: true };
    };
    zonasCubiertas: {
      include: {
        centros: {
          select: {
            id: true;
            nombre: true;
            latitud: true;
            longitud: true;
          };
        };
      };
    };
    paradas: {
      orderBy: { orden: 'asc' };
      include: { pedidoAsociados: true };
    };
    pedidos: true;
    asignada: true;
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
          idVehiculo: data.idVehiculo,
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
        idVehiculo: true,
        asignada: { select: { idrepartidor: true } },
        validada: {
          select: { idSupervisor: true, aprobadoRechazado: true },
        },
        realizada: { select: { idRepartidor: true } },
        paradas: {
          where: {
            OR: [
              { estadoEjecucion: null },
              { estadoEjecucion: PrismaEstadoParada.Pendiente },
            ],
          },
          select: { id: true },
        },
        _count: { select: { pedidos: true, paradas: true } },
      },
    });
    if (!row) return null;
    return {
      id: row.id,
      estado: row.estado as EstadoRuta,
      idLogistico: row.idLogistico,
      idVehiculo: row.idVehiculo,
      asignada: row.asignada
        ? { idrepartidor: row.asignada.idrepartidor }
        : null,
      validada: row.validada
        ? {
            idSupervisor: row.validada.idSupervisor,
            aprobadoRechazado: row.validada.aprobadoRechazado,
          }
        : null,
      realizada: row.realizada
        ? { idRepartidor: row.realizada.idRepartidor }
        : null,
      pedidosCount: row._count.pedidos,
      paradasCount: row._count.paradas,
      paradasPendientes: row.paradas.length,
    };
  }

  async actualizar(
    id: number,
    data: ActualizarRutaData,
  ): Promise<RutaDetalleReadModel> {
    const { reiniciarValidacion, ...rutaData } = data;
    const updateData: Prisma.RutaUpdateInput = {};

    if (rutaData.estado !== undefined) updateData.estado = rutaData.estado;
    if (rutaData.fechaRealizacion !== undefined) {
      updateData.fechaRealizacion = rutaData.fechaRealizacion;
    }
    if (rutaData.proporcionPedidosTipoEntrega !== undefined) {
      updateData.proporcionPedidosTipoEntrega =
        rutaData.proporcionPedidosTipoEntrega;
    }
    if (rutaData.cantidadTotalPedidos !== undefined) {
      updateData.cantidadTotalPedidos = rutaData.cantidadTotalPedidos;
    }
    if (rutaData.idReporte !== undefined) {
      updateData.reporte = { connect: { id: rutaData.idReporte } };
    }
    if (rutaData.zonasIds !== undefined) {
      updateData.zonasCubiertas = {
        set: rutaData.zonasIds.map((zid: number) => ({ id: zid })),
      };
    }
    if (rutaData.pedidosIds !== undefined) {
      updateData.pedidos = {
        set: rutaData.pedidosIds.map((pid: number) => ({ id: pid })),
      };
    }

    const row: RutaDetalleRow = await this.prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        const actualizada = await tx.ruta.update({
          where: { id },
          data: updateData,
          include: RUTA_DETALLE_INCLUDE,
        });

        if (reiniciarValidacion) {
          await tx.validar.deleteMany({ where: { idRuta: id } });
        }


        return actualizada;
      },
    );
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

  async findRutaParaValidacion(
    idRuta: number,
  ): Promise<RutaParaValidacion | null> {
    return this.prisma.ruta.findUnique({
      where: { id: idRuta },
      select: {
        id: true,
        estado: true,
        validada: {
          select: { idSupervisor: true, aprobadoRechazado: true },
        },
        pedidos: { select: { idCentro: true } },
        zonasCubiertas: {
          select: { centros: { select: { id: true } } },
        },
      },
    });
  }

  async findCentrosAutorizados(
    userId: number,
    rol: string,
  ): Promise<number[]> {
    const centros = await this.prisma.centroDeDistribucion.findMany({
      where: this.filtroCentrosPorRol(userId, rol),
      select: { id: true },
    });
    return centros.map((centro) => centro.id);
  }

  async zonasExisten(ids: number[]): Promise<boolean> {
    const unicos = [...new Set(ids)];
    if (unicos.length === 0) return true;

    const count = await this.prisma.zona.count({
      where: { id: { in: unicos } },
    });

    return count === unicos.length;
  }

  async crearValidacion(
    input: CrearValidacionRutaInput,
  ): Promise<ValidacionRutaCreada> {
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

  async guardarSolicitudCambioRuta(
    input: GuardarSolicitudCambioRutaInput,
  ): Promise<ValidacionRutaCreada> {
    return this.prisma.validar.upsert({
      where: { idRuta: input.idRuta },
      create: {
        idRuta: input.idRuta,
        idSupervisor: input.idSupervisor,
        fecha: input.fecha,
        observaciones: input.observaciones,
        aprobadoRechazado: false,
      },
      update: {
        idSupervisor: input.idSupervisor,
        fecha: input.fecha,
        observaciones: input.observaciones,
        aprobadoRechazado: false,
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
      await tx.pedido.updateMany({
        where: { idRuta: input.idRuta },
        data: { estado: PrismaEstadoPedido.En_Ruta },
      });
      await tx.parada.updateMany({
        where: { rutas: { some: { id: input.idRuta } } },
        data: { estadoEjecucion: PrismaEstadoParada.Pendiente },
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

  async obtenerParadaParaEntrega(
    idRuta: number,
    idParada: number,
  ): Promise<ParadaParaEntrega | null> {
    const row = await this.prisma.ruta.findUnique({
      where: { id: idRuta },
      select: {
        id: true,
        estado: true,
        asignada: { select: { idrepartidor: true } },
        paradas: {
          where: { id: idParada },
          select: {
            id: true,
            estadoEjecucion: true,
            pedidoAsociados: { select: { id: true } },
          },
        },
      },
    });
    const parada = row?.paradas[0];
    if (!row || !parada) return null;

    return {
      idRuta: row.id,
      estadoRuta: row.estado as EstadoRuta,
      idRepartidorAsignado: row.asignada?.idrepartidor ?? null,
      parada: {
        id: parada.id,
        estadoEjecucion: parada.estadoEjecucion as EstadoParada | null,
        pedidos: parada.pedidoAsociados.map((pedido) => pedido.id),
      },
    };
  }

  async registrarEntrega(
    data: RegistrarEntregaData,
  ): Promise<RutaDetalleReadModel> {
    const estadoParada =
      data.estado === 'Entregado'
        ? PrismaEstadoParada.Visitada
        : PrismaEstadoParada.Fallida;
    const estadoPedido =
      data.estado === 'Entregado'
        ? PrismaEstadoPedido.Entregado
        : PrismaEstadoPedido.Fallido;

    const row = await this.prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        await tx.parada.update({
          where: { id: data.idParada },
          data: {
            estadoEjecucion: estadoParada,
            observacionEntrega: data.observacion,
          },
        });
        await tx.pedido.updateMany({
          where: { idParada: data.idParada },
          data: { estado: estadoPedido, fechaEntrega: data.fechaEntrega },
        });
        return tx.ruta.findUnique({
          where: { id: data.idRuta },
          include: RUTA_DETALLE_INCLUDE,
        });
      },
    );
    if (!row) throw new Error('Ruta no encontrada tras registrar la entrega');
    return this.aRutaDetalle(row);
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
        logistico: true,
        vehiculoProgramado: {
          select: { id: true, capacidad: true, flotaID: true },
        },
        zonasCubiertas: {
          include: {
            centros: {
              select: {
                id: true,
                nombre: true,
                latitud: true,
                longitud: true,
              },
            },
          },
        },
        paradas: {
          orderBy: { orden: 'asc' },
          include: { pedidoAsociados: true },
        },
        pedidos: true,
        asignada: true,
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
      ...('vehiculoProgramado' in row && row.vehiculoProgramado !== undefined
        ? { vehiculo: row.vehiculoProgramado }
        : {}),
      ...('logistico' in row && row.logistico !== undefined
        ? { logistico: row.logistico }
        : {}),
      ...('zonasCubiertas' in row && row.zonasCubiertas !== undefined
        ? { zonasCubiertas: row.zonasCubiertas }
        : {}),
      ...('pedidos' in row && row.pedidos !== undefined
        ? { pedidos: row.pedidos }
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
      vehiculo: row.vehiculoProgramado,
      logistico: row.logistico,
      zonasCubiertas: row.zonasCubiertas,
      pedidos: row.pedidos,
      paradas: row.paradas,
    };
  }

  async obtenerCentroDeRuta(idRuta: number): Promise<number | null> {
    const ruta = await this.prisma.ruta.findUnique({
      where: { id: idRuta },
      select: {
        pedidos: { select: { idCentro: true }, take: 1 },
      },
    });
    return ruta?.pedidos[0]?.idCentro ?? null;
  }

  private filtroCentrosPorRol(userId: number, rol: string) {
    if (rol === RolEfectivo.SUPERVISOR) {
      return { coordinadorValidadRutas: { some: { idUser: userId } } };
    }
    if (rol === RolEfectivo.LOGISTICO) {
      return { coordinadorCrearRutas: { some: { idUser: userId } } };
    }
    return {
      OR: [
        { coordinadorCrearRutas: { some: { idUser: userId } } },
        { coordinadorValidadRutas: { some: { idUser: userId } } },
      ],
    };
  }
}
