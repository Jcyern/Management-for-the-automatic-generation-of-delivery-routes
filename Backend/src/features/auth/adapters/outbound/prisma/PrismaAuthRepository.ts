import { Injectable } from '@nestjs/common';
import {
  RolCoordinador,
  RolUser,
} from '../../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import { RolEfectivo } from '../../../domain/RolEfectivo.js';
import type {
  AuthRepositoryPort,
  DatosRegistroUsuario,
  UsuarioPersistido,
  UsuarioRegistrado,
} from '../../../application/ports/AuthRepositoryPort.js';

@Injectable()
export class PrismaAuthRepository implements AuthRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async buscarPorCorreo(correo: string): Promise<UsuarioPersistido | null> {
    return this.prisma.usuario.findUnique({
      where: { correo },
      include: {
        coordinador: {
          include: {
            logistico: true,
            supervisor: true,
            administrador: true,
            centrosCrearRuta: { select: { id: true, nombre: true } },
            centrosValidarRuta: { select: { id: true, nombre: true } },
          },
        },
        repartidor: {
          include: { centros: true, flota: true },
        },
      },
    });
  }

  async actualizarPassword(id: number, password: string): Promise<void> {
    await this.prisma.usuario.update({
      where: { id },
      data: { password },
    });
  }

  async registrarUsuario(
    data: DatosRegistroUsuario,
  ): Promise<UsuarioRegistrado> {
    return this.prisma.$transaction(async (tx) => {
      const usuario = await tx.usuario.create({
        data: {
          correo: data.correo,
          password: data.password,
          nombre: data.nombre,
          rol:
            data.tipo === 'COORDINADOR'
              ? RolUser.COORDINADOR
              : RolUser.REPARTIDOR,
        },
      });

      if (data.tipo === 'REPARTIDOR') {
        await tx.repartidor.create({
          data: {
            idUser: usuario.id,
            nombre: data.nombre,
            edad: data.edad,
            idFlota: data.idFlota,
            centros: {
              connect: data.centrosIds.map((id) => ({ id })),
            },
          },
        });
      } else {
        await tx.coordinadorLogistico.create({
          data: {
            idUser: usuario.id,
            nombre: data.nombre,
            especialidad: data.especialidad as RolCoordinador,
            centrosCrearRuta: {
              connect: data.centrosCrearIds.map((id) => ({ id })),
            },
            centrosValidarRuta: {
              connect: data.centrosValidarIds.map((id) => ({ id })),
            },
          },
        });

        if (data.rolEfectivo === RolEfectivo.LOGISTICO) {
          await tx.logistico.create({
            data: { id: usuario.id, nombre: data.nombre },
          });
        } else if (data.rolEfectivo === RolEfectivo.SUPERVISOR) {
          await tx.supervisorLogistico.create({
            data: { id: usuario.id, nombre: data.nombre },
          });
        } else {
          await tx.administrador.create({
            data: { id: usuario.id, nombre: data.nombre },
          });
        }
      }

      const { password: _password, ...creado } = usuario;

      return creado;
    });
  }
}
