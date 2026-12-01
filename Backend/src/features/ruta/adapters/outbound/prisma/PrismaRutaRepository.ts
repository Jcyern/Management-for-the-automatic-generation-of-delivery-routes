import { Injectable } from '@nestjs/common';
import { EstadoRuta } from '../../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import type {
  AsignacionRuta,
  CrearAsignacionRutaInput,
  RutaRepositoryPort,
} from '../../../application/ports/RutaRepositoryPort.js';

@Injectable()
export class PrismaRutaRepository implements RutaRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findAssignment(
    idRuta: number,
    idRepartidor: number,
  ): Promise<AsignacionRuta | null> {
    return this.prisma.asignar.findFirst({
      where: { idRuta, idrepartidor: idRepartidor },
    });
  }

  async findActiveAssignmentByDriver(
    idRepartidor: number,
  ): Promise<AsignacionRuta | null> {
    return this.prisma.asignar.findFirst({
      where: {
        idrepartidor: idRepartidor,
        ruta: {
          estado: { in: [EstadoRuta.Pendiente, EstadoRuta.En_Curso] },
        },
      },
    });
  }

  async createAssignment(
    data: CrearAsignacionRutaInput,
  ): Promise<AsignacionRuta> {
    return this.prisma.asignar.create({
      data,
      include: { repartidor: true, coordinador: true },
    });
  }
}
