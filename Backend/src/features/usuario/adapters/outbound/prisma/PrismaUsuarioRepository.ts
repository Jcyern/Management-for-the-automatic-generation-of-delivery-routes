import { Injectable } from '@nestjs/common';
import { EstadoRuta } from '../../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import type {
  UsuarioAdminDatos,
  UsuarioRepositoryPort,
} from '../../../application/ports/UsuarioRepositoryPort.js';

const USUARIO_INCLUDE = {
  coordinador: {
    select: {
      especialidad: true,
      centrosCrearRuta: { select: { id: true, nombre: true } },
      centrosValidarRuta: { select: { id: true, nombre: true } },
    },
  },
  repartidor: {
    select: {
      edad: true,
      flota: { select: { id: true, nombre: true } },
      centros: { select: { id: true, nombre: true } },
    },
  },
} as const;

type UsuarioRow = {
  id: number;
  correo: string;
  nombre: string;
  rol: string;
  coordinador: {
    especialidad: string;
    centrosCrearRuta: Array<{ id: number; nombre: string }>;
    centrosValidarRuta: Array<{ id: number; nombre: string }>;
  } | null;
  repartidor: {
    edad: number;
    flota: { id: number; nombre: string };
    centros: Array<{ id: number; nombre: string }>;
  } | null;
};

@Injectable()
export class PrismaUsuarioRepository implements UsuarioRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async listar(): Promise<UsuarioAdminDatos[]> {
    const rows = await this.prisma.usuario.findMany({
      where: { eliminadoEn: null },
      include: USUARIO_INCLUDE,
      orderBy: { id: 'asc' },
    });

    return (rows as UsuarioRow[]).map((row) => ({
      id: row.id,
      correo: row.correo,
      nombre: row.nombre,
      rol: row.rol,
      coordinador: row.coordinador
        ? {
            especialidad: row.coordinador.especialidad,
            centrosCrearRuta: row.coordinador.centrosCrearRuta,
            centrosValidarRuta: row.coordinador.centrosValidarRuta,
          }
        : null,
      repartidor: row.repartidor
        ? {
            edad: row.repartidor.edad,
            flota: row.repartidor.flota,
            centros: row.repartidor.centros,
          }
        : null,
    }));
  }

  async buscarPorId(id: number): Promise<UsuarioAdminDatos | null> {
    const row = await this.prisma.usuario.findFirst({
      where: { id, eliminadoEn: null },
      include: USUARIO_INCLUDE,
    });

    if (!row) return null;

    const usuario = row as UsuarioRow;
    return {
      id: usuario.id,
      correo: usuario.correo,
      nombre: usuario.nombre,
      rol: usuario.rol,
      coordinador: usuario.coordinador
        ? {
            especialidad: usuario.coordinador.especialidad,
            centrosCrearRuta: usuario.coordinador.centrosCrearRuta,
            centrosValidarRuta: usuario.coordinador.centrosValidarRuta,
          }
        : null,
      repartidor: usuario.repartidor
        ? {
            edad: usuario.repartidor.edad,
            flota: usuario.repartidor.flota,
            centros: usuario.repartidor.centros,
          }
        : null,
    };
  }

  async marcarEliminado(id: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // El usuario desaparece de las asignaciones activas de centros. El
      // historial de pedidos, rutas y reprogramaciones no se toca.
      await tx.$executeRaw`DELETE FROM "_AsignarCentro" WHERE "B" = ${id}`;
      await tx.$executeRaw`DELETE FROM "_CrearRutas" WHERE "B" = ${id}`;
      await tx.$executeRaw`DELETE FROM "_ValidarRutas" WHERE "B" = ${id}`;

      await tx.usuario.update({
        where: { id },
        data: { eliminadoEn: new Date() },
      });
    });
  }

  async tieneTrabajoActivo(id: number): Promise<boolean> {
    const [
      asignacionesActivas,
      rutasActivas,
      reprogramacionesPendientes,
      realizacionesActivas,
    ] = await Promise.all([
      this.prisma.asignar.count({
        where: {
          OR: [{ idcoordinador: id }, { idrepartidor: id }],
          ruta: { estado: { not: EstadoRuta.Terminada } },
        },
      }),
      this.prisma.ruta.count({
        where: {
          idLogistico: id,
          estado: { not: EstadoRuta.Terminada },
        },
      }),
      this.prisma.reprogramar.count({
        where: {
          OR: [{ idCoordinador: id }, { idRepartidor: id }],
          resultado: null,
        },
      }),
      this.prisma.realizar.count({
        where: {
          idRepartidor: id,
          ruta: { estado: { not: EstadoRuta.Terminada } },
        },
      }),
    ]);

    return (
      asignacionesActivas +
        rutasActivas +
        reprogramacionesPendientes +
        realizacionesActivas >
      0
    );
  }
}
