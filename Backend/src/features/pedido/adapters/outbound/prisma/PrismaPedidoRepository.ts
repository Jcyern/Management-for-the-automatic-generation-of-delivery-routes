import { Injectable } from '@nestjs/common';
import {
  EstadoPedido,
  Prioridad,
  Prisma,
  RolCoordinador,
  TipoPedido,
} from '../../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import {
  Pedido,
  type EstadoPedidoDominio,
  type PrioridadPedido,
  type TipoEntregaPedido,
} from '../../../domain/Pedido.js';
import type { ListarPedidosFiltro } from '../../../application/dto/PedidoDtos.js';
import { truncarAMinuto } from '../../../application/services/PedidoDuplicadoPolicy.js';
import type {
  PedidoDuplicateCriteria,
  PedidoRepositoryPort,
} from '../../../application/ports/PedidoRepositoryPort.js';

const PEDIDO_INCLUDE = {
  centro: true,
  coordinador: true,
} as const;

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

const TIPO_ENTREGA_A_PRISMA: Record<TipoEntregaPedido, TipoPedido> = {
  paqueteria: TipoPedido.Paqueteria,
  documentos: TipoPedido.Documentos,
  perecederos: TipoPedido.Perecederos,
};

const TIPO_ENTREGA_DESDE_PRISMA: Record<TipoPedido, TipoEntregaPedido> = {
  [TipoPedido.Paqueteria]: 'paqueteria',
  [TipoPedido.Documentos]: 'documentos',
  [TipoPedido.Perecederos]: 'perecederos',
  // Historical database value; the current contract does not expose it.
  [TipoPedido.Sin_Clasificar]: 'paqueteria',
};

const ESTADO_A_PRISMA: Record<EstadoPedidoDominio, EstadoPedido> = {
  pendiente: EstadoPedido.Pendiente,
  entregado: EstadoPedido.Entregado,
  fallido: EstadoPedido.Fallido,
  en_ruta: EstadoPedido.En_Ruta,
};

const ESTADO_DESDE_PRISMA: Record<EstadoPedido, EstadoPedidoDominio> = {
  [EstadoPedido.Pendiente]: 'pendiente',
  [EstadoPedido.Entregado]: 'entregado',
  [EstadoPedido.Fallido]: 'fallido',
  [EstadoPedido.En_Ruta]: 'en_ruta',
};

interface PedidoRow {
  id: number;
  prioridad: Prioridad;
  tipoEntrega: TipoPedido;
  fechaPrevista: Date;
  fechaEntrega: Date | null;
  estado: EstadoPedido;
  destinatario: string;
  direccion: string;
  latitud: number | null;
  longitud: number | null;
  idParada: number | null;
  idCentro: number;
  idCoordinador: number;
  idRuta: number | null;
  idZona: number;
  centro: {
    id: number;
    nombre: string;
    programaLogistico: string;
    direccion: string | null;
    latitud: number | null;
    longitud: number | null;
  };
  coordinador: {
    idUser: number;
    nombre: string;
    especialidad: RolCoordinador;
  };
}

function aDominio(row: PedidoRow): Pedido {
  return Pedido.rehidratar({
    id: row.id,
    prioridad: PRIORIDAD_DESDE_PRISMA[row.prioridad],
    tipoEntrega: TIPO_ENTREGA_DESDE_PRISMA[row.tipoEntrega],
    fechaPrevista: row.fechaPrevista,
    fechaEntrega: row.fechaEntrega,
    estado: ESTADO_DESDE_PRISMA[row.estado],
    destinatario: row.destinatario,
    direccion: row.direccion,
    coordenadas:
      row.latitud !== null && row.longitud !== null
        ? { latitud: row.latitud, longitud: row.longitud }
        : null,
    idParada: row.idParada,
    idCentro: row.idCentro,
    idCoordinador: row.idCoordinador,
    idRuta: row.idRuta,
    idZona: row.idZona,
    centro: { ...row.centro },
    coordinador: { ...row.coordinador },
  });
}

@Injectable()
export class PrismaPedidoRepository implements PedidoRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async guardar(pedido: Pedido): Promise<Pedido> {
    const tipoEntrega =
      pedido.tipoEntrega !== null
        ? TIPO_ENTREGA_A_PRISMA[pedido.tipoEntrega]
        : pedido.id === null
          ? TipoPedido.Paqueteria
          : undefined;

    const data = {
      ...(pedido.prioridad !== null
        ? { prioridad: PRIORIDAD_A_PRISMA[pedido.prioridad] }
        : {}),
      ...(tipoEntrega !== undefined ? { tipoEntrega } : {}),
      ...(pedido.estado !== null
        ? { estado: ESTADO_A_PRISMA[pedido.estado] }
        : {}),
      destinatario: pedido.destinatario,
      direccion: pedido.direccion,
      latitud: pedido.coordenadas?.latitud ?? null,
      longitud: pedido.coordenadas?.longitud ?? null,
      idParada: pedido.idParada,
      idCentro: pedido.idCentro,
      idCoordinador: pedido.idCoordinador,
      idRuta: pedido.idRuta,
      idZona: pedido.idZona,
    };

    if (pedido.id === null) {
      const fechaPrevista = pedido.fechaPrevista;
      if (fechaPrevista === null) {
        throw new Error('No se puede persistir un pedido sin fecha prevista.');
      }

      const row = await this.prisma.pedido.create({
        data: { ...data, fechaPrevista, fechaEntrega: null },
        include: PEDIDO_INCLUDE,
      });
      return aDominio(row as PedidoRow);
    }

    const row = await this.prisma.pedido.update({
      where: { id: pedido.id },
      data: {
        ...data,
        ...(pedido.fechaPrevista !== null
          ? { fechaPrevista: pedido.fechaPrevista }
          : {}),
        fechaEntrega: pedido.fechaEntrega,
      },
      include: PEDIDO_INCLUDE,
    });

    return aDominio(row as PedidoRow);
  }

  async buscarPorId(id: number): Promise<Pedido | null> {
    const row = await this.prisma.pedido.findUnique({
      where: { id },
      include: PEDIDO_INCLUDE,
    });
    return row ? aDominio(row as PedidoRow) : null;
  }

  async findDuplicate(data: PedidoDuplicateCriteria): Promise<Pedido | null> {
    // Compare only hour and minute: two orders whose expected date falls in
    // the same minute are considered the same delivery.
    const desde = truncarAMinuto(data.fechaPrevista);
    const hasta = new Date(desde.getTime() + 60_000);

    const row = await this.prisma.pedido.findFirst({
      where: {
        idCentro: data.idCentro,
        idZona: data.idZona,
        direccion: { equals: data.direccion, mode: 'insensitive' },
        destinatario: { equals: data.destinatario, mode: 'insensitive' },
        tipoEntrega: TIPO_ENTREGA_A_PRISMA[data.tipoEntrega],
        prioridad: PRIORIDAD_A_PRISMA[data.prioridad],
        fechaPrevista: { gte: desde, lt: hasta },
      },
      include: PEDIDO_INCLUDE,
    });
    return row ? aDominio(row as PedidoRow) : null;
  }

  async listar(filtro: ListarPedidosFiltro = {}): Promise<Pedido[]> {
    const where: Prisma.PedidoWhereInput = {
      ...(filtro.estado !== undefined
        ? { estado: ESTADO_A_PRISMA[filtro.estado] }
        : {}),
      ...(filtro.tipoEntrega !== undefined
        ? { tipoEntrega: TIPO_ENTREGA_A_PRISMA[filtro.tipoEntrega] }
        : {}),
      ...(filtro.prioridad !== undefined
        ? { prioridad: PRIORIDAD_A_PRISMA[filtro.prioridad] }
        : {}),
      ...(filtro.idZona !== undefined ? { idZona: filtro.idZona } : {}),
      ...(filtro.idCentros !== undefined
        ? { idCentro: { in: filtro.idCentros } }
        : {}),
    };

    const rows = await this.prisma.pedido.findMany({
      where,
      include: PEDIDO_INCLUDE,
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => aDominio(row as PedidoRow));
  }

  async eliminar(id: number): Promise<Pedido> {
    return this.prisma.$transaction(async (tx) => {
      await tx.reprogramar.deleteMany({ where: { idPedido: id } });
      const row = await tx.pedido.delete({
        where: { id },
        include: PEDIDO_INCLUDE,
      });
      return aDominio(row as PedidoRow);
    });
  }
}
