import { Injectable } from '@nestjs/common';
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
}
