import { Injectable } from '@nestjs/common';
import {
  EstadoPedido,
  Prioridad,
  Prisma,
  TipoPedido,
} from '../../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import type {
  EstadoPedidoDominio,
  PrioridadPedido,
} from '../../../../pedido/domain/Pedido.js';
import type {
  CentroComparativaDatos,
  PedidoMasGestionadoReporte,
  ReporteFiltro,
  RutaPorCentroReporte,
  RutaRendimientoDatos,
  RutaValidadaReporte,
  TipoPedidoReporte,
} from '../../../application/dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../../../application/ports/ReporteRepositoryPort.js';

const PRIORIDAD_A_PRISMA: Record<PrioridadPedido, Prioridad> = {
  baja: Prioridad.Baja,
  media: Prioridad.Media,
  urgente: Prioridad.Urgente,
};

const PRIORIDAD_DESDE_PRISMA: Record<Prioridad, PrioridadPedido> = {
  [Prioridad.Baja]: 'baja',
  [Prioridad.Media]: 'media',
  [Prioridad.Urgente]: 'urgente',
};

const ESTADO_DESDE_PRISMA: Record<EstadoPedido, EstadoPedidoDominio> = {
  [EstadoPedido.Pendiente]: 'pendiente',
  [EstadoPedido.En_Ruta]: 'en_ruta',
  [EstadoPedido.Entregado]: 'entregado',
  [EstadoPedido.Fallido]: 'fallido',
};

const TIPO_DESDE_PRISMA: Record<TipoPedido, TipoPedidoReporte> = {
  [TipoPedido.Paqueteria]: 'paqueteria',
  [TipoPedido.Perecederos]: 'perecederos',
  [TipoPedido.Documentos]: 'documentos',
  [TipoPedido.Sin_Clasificar]: 'sin_clasificar',
};

const CENTRO_INCLUDE = {
  pedidos: {
    select: {
      idCentro: true,
      centro: { select: { nombre: true } },
    },
  },
  zonasCubiertas: {
    select: {
      nombre: true,
      centros: { select: { nombre: true } },
    },
  },
} as const;

function nombresDeCentro(
  centros: Iterable<{ nombre: string }>,
): string[] {
  return [...new Set([...centros].map((centro) => centro.nombre))];
}

@Injectable()
export class PrismaReporteRepository implements ReporteRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findCentrosAutorizados(userId: number): Promise<number[]> {
    const centros = await this.prisma.centroDeDistribucion.findMany({
      where: {
        coordinadorValidadRutas: { some: { idUser: userId } },
      },
      select: { id: true },
    });

    return centros.map((centro) => centro.id);
  }

  async listarRutasPorCentro(
    filtro: ReporteFiltro,
  ): Promise<RutaPorCentroReporte[]> {
    const rows = await this.prisma.ruta.findMany({
      where: {
        ...this.filtroRuta(filtro),
        ...(this.tieneRango(filtro)
          ? {
              fechaRealizacion: {
                ...(filtro.fechaDesde
                  ? { gte: filtro.fechaDesde }
                  : {}),
                ...(filtro.fechaHasta
                  ? { lte: filtro.fechaHasta }
                  : {}),
              },
            }
          : {}),
      },
      include: {
        logistico: { select: { nombre: true } },
        ...CENTRO_INCLUDE,
      },
      orderBy: { fechaRealizacion: 'desc' },
    });

    return rows.map((row) => {
      const centros = [
        ...row.pedidos.map((pedido) => pedido.centro),
        ...row.zonasCubiertas.flatMap((zona) => zona.centros),
      ];
      const nombres = nombresDeCentro(centros);

      return {
        idRuta: row.id,
        centro: nombres.join(', ') || 'Sin centro',
        creador: row.logistico.nombre,
        fecha: row.fechaRealizacion,
        estado: row.estado,
        cantidadPedidos: row.cantidadTotalPedidos,
        proporcionPedidosTipoEntrega: row.proporcionPedidosTipoEntrega,
        zonas: row.zonasCubiertas.map((zona) => zona.nombre),
      };
    });
  }

  async listarPedidosMasGestionados(
    filtro: ReporteFiltro,
  ): Promise<PedidoMasGestionadoReporte[]> {
    const where: Prisma.PedidoWhereInput = {
      ...(filtro.idCentros
        ? { idCentro: { in: filtro.idCentros } }
        : {}),
      ...(filtro.prioridad
        ? { prioridad: PRIORIDAD_A_PRISMA[filtro.prioridad]! }
        : {}),
      ...(this.tieneRango(filtro)
        ? {
            fechaPrevista: {
              ...(filtro.fechaDesde ? { gte: filtro.fechaDesde } : {}),
              ...(filtro.fechaHasta ? { lte: filtro.fechaHasta } : {}),
            },
          }
        : {}),
    };

    const grupos = await this.prisma.pedido.groupBy({
      by: ['idZona', 'prioridad'],
      where,
      _count: { _all: true },
    });

    const zonas = await this.prisma.zona.findMany({
      where: {
        id: { in: grupos.map((grupo) => grupo.idZona) },
      },
      select: { id: true, nombre: true },
    });
    const nombrePorZona = new Map(
      zonas.map((zona) => [zona.id, zona.nombre]),
    );

    return grupos
      .map((grupo) => ({
        zona:
          nombrePorZona.get(grupo.idZona) ?? `Zona #${grupo.idZona}`,
        prioridad: PRIORIDAD_DESDE_PRISMA[grupo.prioridad]!,
        cantidad: grupo._count._all,
      }))
      .sort((a, b) => b.cantidad - a.cantidad);
  }

  async listarRutasValidadas(
    filtro: ReporteFiltro,
  ): Promise<RutaValidadaReporte[]> {
    const rutaWhere = this.filtroRutaCentroPrioridad(filtro);

    const rows = await this.prisma.validar.findMany({
      where: {
        ...(this.tieneRango(filtro)
          ? {
              fecha: {
                ...(filtro.fechaDesde
                  ? { gte: filtro.fechaDesde }
                  : {}),
                ...(filtro.fechaHasta
                  ? { lte: filtro.fechaHasta }
                  : {}),
              },
            }
          : {}),
        ...(Object.keys(rutaWhere).length > 0
          ? { ruta: { is: rutaWhere } }
          : {}),
      },
      include: {
        supervisor: { select: { nombre: true } },
        ruta: {
          include: CENTRO_INCLUDE,
        },
      },
      orderBy: { fecha: 'desc' },
    });

    return rows.map((row) => {
      const centros = [
        ...row.ruta.pedidos.map((pedido) => pedido.centro),
        ...row.ruta.zonasCubiertas.flatMap((zona) => zona.centros),
      ];
      const nombres = nombresDeCentro(centros);

      return {
        idRuta: row.idRuta,
        centro: nombres.join(', ') || 'Sin centro',
        revisor: row.supervisor.nombre,
        fecha: row.fecha,
        observaciones: row.observaciones,
        aprobada: row.aprobadoRechazado,
        cantidadPedidos: row.ruta.cantidadTotalPedidos,
      };
    });
  }

  async listarRutasParaRendimiento(
    filtro: ReporteFiltro,
  ): Promise<RutaRendimientoDatos[]> {
    const rows = await this.prisma.ruta.findMany({
      where: {
        ...this.filtroRuta(filtro),
        ...(this.tieneRango(filtro)
          ? {
              fechaRealizacion: {
                ...(filtro.fechaDesde
                  ? { gte: filtro.fechaDesde }
                  : {}),
                ...(filtro.fechaHasta
                  ? { lte: filtro.fechaHasta }
                  : {}),
              },
            }
          : {}),
        asignada: { isNot: null },
      },
      select: {
        id: true,
        asignada: {
          select: {
            idrepartidor: true,
            repartidor: { select: { nombre: true } },
          },
        },
        paradas: {
          select: {
            id: true,
            pedidoAsociados: {
              select: {
                id: true,
                estado: true,
                prioridad: true,
                fechaPrevista: true,
                fechaEntrega: true,
              },
            },
          },
        },
      },
    });

    return rows.flatMap((row) =>
      row.asignada
        ? [
            {
              idRuta: row.id,
              idRepartidor: row.asignada.idrepartidor,
              repartidor: row.asignada.repartidor.nombre,
              paradas: row.paradas.map((parada) => ({
                id: parada.id,
                pedidos: parada.pedidoAsociados.map((pedido) => ({
                  id: pedido.id,
                  estado: ESTADO_DESDE_PRISMA[pedido.estado]!,
                  prioridad: PRIORIDAD_DESDE_PRISMA[pedido.prioridad]!,
                  fechaPrevista: pedido.fechaPrevista,
                  fechaEntrega: pedido.fechaEntrega,
                })),
              })),
            },
          ]
        : [],
    );
  }

  async obtenerDatosComparativa(
    idCentros: number[],
  ): Promise<CentroComparativaDatos[]> {
    const centros = await this.prisma.centroDeDistribucion.findMany({
      where: { id: { in: idCentros } },
      select: {
        id: true,
        nombre: true,
        pedidos: {
          select: {
            idZona: true,
            prioridad: true,
            tipoEntrega: true,
            idRuta: true,
            zona: { select: { nombre: true } },
          },
        },
      },
    });

    const rutas = await this.prisma.ruta.findMany({
      where: {
        pedidos: { some: { idCentro: { in: idCentros } } },
      },
      select: {
        proporcionPedidosTipoEntrega: true,
        cantidadTotalPedidos: true,
        pedidos: {
          where: { idCentro: { in: idCentros } },
          select: { idCentro: true },
        },
      },
    });

    const rutasPorCentro = new Map<
      number,
      Array<{
        proporcionPedidosTipoEntrega: number;
        cantidadTotalPedidos: number;
      }>
    >();

    for (const ruta of rutas) {
      const centrosDeRuta = new Set(
        ruta.pedidos.map((pedido) => pedido.idCentro),
      );

      for (const idCentro of centrosDeRuta) {
        const lista = rutasPorCentro.get(idCentro) ?? [];
        lista.push({
          proporcionPedidosTipoEntrega:
            ruta.proporcionPedidosTipoEntrega,
          cantidadTotalPedidos: ruta.cantidadTotalPedidos,
        });
        rutasPorCentro.set(idCentro, lista);
      }
    }

    return centros.map((centro) => ({
      idCentro: centro.id,
      nombre: centro.nombre,
      pedidos: centro.pedidos.map((pedido) => ({
        idZona: pedido.idZona,
        zona: pedido.zona.nombre,
        prioridad: PRIORIDAD_DESDE_PRISMA[pedido.prioridad]!,
        tipoEntrega: TIPO_DESDE_PRISMA[pedido.tipoEntrega]!,
        idRuta: pedido.idRuta,
      })),
      rutas: rutasPorCentro.get(centro.id) ?? [],
    }));
  }

  private filtroRutaCentroPrioridad(
    filtro: ReporteFiltro,
  ): Prisma.RutaWhereInput {
    return {
      ...(filtro.idCentros
        ? { pedidos: { some: { idCentro: { in: filtro.idCentros } } } }
        : {}),
      ...(filtro.prioridad
        ? {
            pedidos: {
              some: {
                ...(filtro.idCentros
                  ? { idCentro: { in: filtro.idCentros } }
                  : {}),
                prioridad: PRIORIDAD_A_PRISMA[filtro.prioridad]!,
              },
            },
          }
        : {}),
    };
  }

  private filtroRuta(filtro: ReporteFiltro): Prisma.RutaWhereInput {
    return this.filtroRutaCentroPrioridad(filtro);
  }

  private tieneRango(filtro: ReporteFiltro): boolean {
    return filtro.fechaDesde !== undefined || filtro.fechaHasta !== undefined;
  }
}
