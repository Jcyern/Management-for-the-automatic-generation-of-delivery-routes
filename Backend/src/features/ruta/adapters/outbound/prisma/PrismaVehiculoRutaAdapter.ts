import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import type {
  DatosVehiculoRuta,
  VehiculoRutaPort,
} from '../../../application/ports/VehiculoRutaPort.js';

/** Adaptador outbound: consulta vehículos y repartidores desde Prisma. */
@Injectable()
export class PrismaVehiculoRutaAdapter implements VehiculoRutaPort {
  constructor(private readonly prisma: PrismaService) {}

  async obtenerVehiculo(id: number): Promise<DatosVehiculoRuta | null> {
    const row = await this.prisma.vehiculo.findUnique({
      where: { id },
      select: { id: true, capacidad: true, flotaID: true },
    });
    return row
      ? { id: row.id, capacidad: row.capacidad, idFlota: row.flotaID }
      : null;
  }

  async obtenerIdFlotaRepartidor(idRepartidor: number): Promise<number | null> {
    const row = await this.prisma.repartidor.findUnique({
      where: { idUser: idRepartidor },
      select: { idFlota: true },
    });
    return row?.idFlota ?? null;
  }
}
