import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prismaModule/prisma.service.js';
import type {
  GeocodingCachePort,
  GuardarGeocodingInput,
} from '../../../application/ports/GeocodingCachePort.js';
import type { Coordenadas } from '../../../geo.types.js';

@Injectable()
export class PrismaGeocodingCacheRepository implements GeocodingCachePort {
  constructor(private readonly prisma: PrismaService) {}

  async buscar(direccionNormalizada: string): Promise<Coordenadas | null> {
    const row = await this.prisma.geocodingCache.findUnique({
      where: { direccionNormalizada },
    });

    return row ? { latitud: row.latitud, longitud: row.longitud } : null;
  }

  async guardar(input: GuardarGeocodingInput): Promise<void> {
    const datos = {
      latitud: input.latitud,
      longitud: input.longitud,
      proveedor: input.proveedor,
    };

    await this.prisma.geocodingCache.upsert({
      where: { direccionNormalizada: input.direccionNormalizada },
      create: { direccionNormalizada: input.direccionNormalizada, ...datos },
      update: datos,
    });
  }
}
