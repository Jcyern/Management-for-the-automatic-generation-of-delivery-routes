import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import type {
  CentroPedidoPort,
  CentroPedidoResumen,
  RolCentroPedido,
} from '../../../application/ports/CentroPedidoPort.js';

/**
 * Prisma adapter for the geographic authorization queries of the Pedido
 * context.
 */
@Injectable()
export class PrismaCentroPedidoAdapter implements CentroPedidoPort {
  constructor(private readonly prisma: PrismaService) {}

  async puedeCrearPedidos(
    idCentro: number,
    idCoordinador: number,
  ): Promise<boolean> {
    const centro = await this.prisma.centroDeDistribucion.findFirst({
      where: {
        id: idCentro,
        coordinadorCrearRutas: { some: { idUser: idCoordinador } },
      },
      select: { id: true },
    });

    return centro !== null;
  }

  async zonaPerteneceAlCentro(
    idZona: number,
    idCentro: number,
  ): Promise<boolean> {
    const zona = await this.prisma.zona.findFirst({
      where: {
        id: idZona,
        centros: { some: { id: idCentro } },
      },
      select: { id: true },
    });

    return zona !== null;
  }

  async listarCentrosParaPedidos(
    idCoordinador: number,
    esAdmin: boolean,
  ): Promise<CentroPedidoResumen[]> {
    return this.prisma.centroDeDistribucion.findMany({
      where: esAdmin
        ? {}
        : { coordinadorCrearRutas: { some: { idUser: idCoordinador } } },
      select: {
        id: true,
        nombre: true,
        zonas: {
          select: { id: true, nombre: true },
          orderBy: { nombre: 'asc' },
        },
      },
      orderBy: { nombre: 'asc' },
    });
  }

  /**
   * Returns the ids of the centers the user is allowed to read or operate on.
   *
   * Administrators see every center. Otherwise the scope is derived from the
   * coordinator or supervisor relation stored on each distribution center.
   */
  async listarCentrosAutorizados(
    idUsuario: number,
    esAdmin: boolean,
    rol?: RolCentroPedido,
  ): Promise<number[]> {
    const centros = await this.prisma.centroDeDistribucion.findMany({
      where: esAdmin ? {} : this.filtroPorRol(idUsuario, rol),
      select: { id: true },
    });

    return centros.map((centro) => centro.id);
  }

  /**
   * Checks whether the user can access a specific center.
   *
   * Administrators always pass. Other users must be linked through either the
   * creation or validation center relation.
   */
  async puedeAccederAlCentro(
    idCentro: number,
    idUsuario: number,
    esAdmin: boolean,
    rol?: RolCentroPedido,
  ): Promise<boolean> {
    if (esAdmin) return true;

    const centro = await this.prisma.centroDeDistribucion.findFirst({
      where: {
        id: idCentro,
        ...this.filtroPorRol(idUsuario, rol),
      },
      select: { id: true },
    });

    return centro !== null;
  }

  /**
   * Builds the center relation filter for the user's effective role.
   *
   * Supervisors validate centers, coordinators create orders there, and an
   * unknown role keeps the previous union of both relations.
   */
  private filtroPorRol(idUsuario: number, rol?: RolCentroPedido) {
    if (rol === 'supervisor') {
      return {
        coordinadorValidadRutas: { some: { idUser: idUsuario } },
      };
    }
    if (rol === 'logistico') {
      return {
        coordinadorCrearRutas: { some: { idUser: idUsuario } },
      };
    }
    return {
      OR: [
        { coordinadorCrearRutas: { some: { idUser: idUsuario } } },
        { coordinadorValidadRutas: { some: { idUser: idUsuario } } },
      ],
    };
  }
}
