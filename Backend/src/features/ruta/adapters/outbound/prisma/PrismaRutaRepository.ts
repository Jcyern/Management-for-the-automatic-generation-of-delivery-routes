import { Injectable } from '@nestjs/common';
import { EstadoRuta } from '../../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import type {
  AsignacionRuta,
  CrearAsignacionRutaInput,
  CrearValidacionRutaInput,
  RutaParaValidacion,
  RutaRepositoryPort,
  ValidacionRutaCreada,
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

  async createValidation(
    data: CrearValidacionRutaInput,
  ): Promise<ValidacionRutaCreada> {
    return this.prisma.validar.create({
      data,
      include: { supervisor: true },
    });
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
