import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';
import type {
  DatosAsignacionRuta,
  RutaReportePort,
} from '../../../application/ports/RutaReportePort.js';

/** Adaptador outbound: lee la asignación de la ruta desde Prisma. */
@Injectable()
export class PrismaRutaReporteAdapter implements RutaReportePort {
  constructor(private readonly prisma: PrismaService) {}

  async obtenerAsignacion(idRuta: number): Promise<DatosAsignacionRuta | null> {
    const ruta = await this.prisma.ruta.findUnique({
      where: { id: idRuta },
      select: { id: true, asignada: { select: { idrepartidor: true } } },
    });
    return ruta
      ? {
          id: ruta.id,
          idRepartidorAsignado: ruta.asignada?.idrepartidor ?? null,
        }
      : null;
  }
}
