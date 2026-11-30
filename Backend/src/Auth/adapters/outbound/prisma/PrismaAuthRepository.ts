import { Injectable } from '@nestjs/common';
import {
  RolCoordinador,
  RolUser,
  type Prisma,
} from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../prismaModule/prisma.service.js';
import type { AuthRepositoryPort } from '../../../application/ports/AuthRepositoryPort.js';
import type {
  RegistrarUsuarioData,
  UsuarioAutenticado,
  UsuarioRegistrado,
} from '../../../domain/auth.types.js';

const USUARIO_AUTH_INCLUDE = {
  coordinador: {
    include: { logistico: true, supervisor: true, administrador: true },
  },
  repartidor: { include: { centros: true, flota: true } },
} satisfies Prisma.UsuarioInclude;

type UsuarioAuthRow = Prisma.UsuarioGetPayload<{
  include: typeof USUARIO_AUTH_INCLUDE;
}>;

@Injectable()
export class PrismaAuthRepository implements AuthRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async buscarPorCorreo(email: string): Promise<UsuarioAutenticado | null> {
    const row = await this.prisma.usuario.findUnique({
      where: { correo: email },
      include: USUARIO_AUTH_INCLUDE,
    });

    return row ? this.aUsuarioAutenticado(row) : null;
  }

  async existePorCorreo(email: string): Promise<boolean> {
    const row = await this.prisma.usuario.findUnique({
      where: { correo: email },
      select: { id: true },
    });
    return row !== null;
  }

  async actualizarPassword(id: number, passwordHash: string): Promise<void> {
    await this.prisma.usuario.update({
      where: { id },
      data: { password: passwordHash },
    });
  }

  async registrar(data: RegistrarUsuarioData): Promise<UsuarioRegistrado> {
    return this.prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        const usuario = await tx.usuario.create({
          data: {
            correo: data.email,
            password: data.passwordHash,
            nombre: data.nombre,
            rol: data.esCoordinador ? RolUser.COORDINADOR : RolUser.REPARTIDOR,
          },
        });

        if (data.esCoordinador) {
          const especialidad = data.especialidad as RolCoordinador;

          await tx.coordinadorLogistico.create({
            data: {
              idUser: usuario.id,
              nombre: data.nombre,
              especialidad,
              centrosCrearRuta: {
                connect: data.centrosCrearIds.map((id) => ({ id })),
              },
              centrosValidarRuta: {
                connect: data.centrosValidarIds.map((id) => ({ id })),
              },
            },
          });

          if (especialidad === RolCoordinador.LOGISTICO) {
            await tx.logistico.create({
              data: { id: usuario.id, nombre: data.nombre },
            });
          } else if (especialidad === RolCoordinador.SUPERVISOR) {
            await tx.supervisorLogistico.create({
              data: { id: usuario.id, nombre: data.nombre },
            });
          } else {
            await tx.administrador.create({
              data: { id: usuario.id, nombre: data.nombre },
            });
          }
        } else {
          await tx.repartidor.create({
            data: {
              idUser: usuario.id,
              nombre: data.nombre,
              edad: data.edad as number,
              idFlota: data.idFlota as number,
              centros: {
                connect: data.centrosIds.map((id) => ({ id })),
              },
            },
          });
        }

        return {
          id: usuario.id,
          correo: usuario.correo,
          nombre: usuario.nombre,
          rol: usuario.rol,
        };
      },
    );
  }

  private aUsuarioAutenticado(row: UsuarioAuthRow): UsuarioAutenticado {
    return {
      id: row.id,
      correo: row.correo,
      nombre: row.nombre,
      password: row.password,
      rol: row.rol,
      coordinador: row.coordinador
        ? {
            idUser: row.coordinador.idUser,
            nombre: row.coordinador.nombre,
            especialidad: row.coordinador.especialidad,
            logistico: row.coordinador.logistico
              ? {
                  id: row.coordinador.logistico.id,
                  nombre: row.coordinador.logistico.nombre,
                }
              : null,
            supervisor: row.coordinador.supervisor
              ? {
                  id: row.coordinador.supervisor.id,
                  nombre: row.coordinador.supervisor.nombre,
                }
              : null,
            administrador: row.coordinador.administrador
              ? {
                  id: row.coordinador.administrador.id,
                  nombre: row.coordinador.administrador.nombre,
                }
              : null,
          }
        : null,
      repartidor: row.repartidor
        ? {
            idUser: row.repartidor.idUser,
            nombre: row.repartidor.nombre,
            edad: row.repartidor.edad,
            idFlota: row.repartidor.idFlota,
            centros: row.repartidor.centros.map((centro) => ({
              id: centro.id,
              nombre: centro.nombre,
            })),
            flota: {
              id: row.repartidor.flota.id,
              nombre: row.repartidor.flota.nombre,
            },
          }
        : null,
    };
  }
}
