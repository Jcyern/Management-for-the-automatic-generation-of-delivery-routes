import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import type { UsuarioCheckerPort } from '../../../application/ports/ExternalPorts.js';

/**
 * Adaptador outbound de PostgreSQL para comprobar la existencia de usuarios.
 * El puerto `UsuarioCheckerPort` no conoce Prisma; este adaptador es el único
 * que consulta la tabla `Usuario`.
 */
@Injectable()
export class PrismaUsuarioCheckerAdapter implements UsuarioCheckerPort {
  constructor(private readonly prisma: PrismaService) {}

  async existe(idUser: number): Promise<boolean> {
    const usuario = await this.prisma.usuario.findFirst({
      where: { id: idUser, eliminadoEn: null },
      select: { id: true },
    });
    return usuario !== null;
  }
}
