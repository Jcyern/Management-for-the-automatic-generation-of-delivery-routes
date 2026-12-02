import { Injectable } from '@nestjs/common';
import { TiempoRealService } from '../../../../../tiempo-real/tiempo-real.service.js';
import type { TiempoRealPort } from '../../../application/ports/ExternalPorts.js';

/**
 * Adaptador outbound de Redis/tiempo real para la disponibilidad de repartidores.
 * No accede a PostgreSQL; esa responsabilidad queda en los adaptadores Prisma.
 */
@Injectable()
export class RedisTiempoRealAdapter implements TiempoRealPort {
  constructor(private readonly tiempoReal: TiempoRealService) {}

  async estaDisponible(idUser: number): Promise<boolean> {
    return this.tiempoReal.obtenerDisponibilidad(idUser);
  }
}
