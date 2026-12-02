import { Module } from '@nestjs/common';
import { PrismaGeocodingCacheRepository } from './adapters/outbound/prisma/PrismaGeocodingCacheRepository.js';
import { GEOCODING_CACHE } from './application/ports/GeocodingCachePort.js';
import { GeocodingService } from './geocoding.service.js';
import { NominatimProvider } from './nominatim.provider.js';
import { GEOCODING_PROVIDER } from './geo.types.js';

@Module({
  providers: [
    GeocodingService,
    { provide: GEOCODING_PROVIDER, useClass: NominatimProvider },
    { provide: GEOCODING_CACHE, useClass: PrismaGeocodingCacheRepository },
  ],
  exports: [GeocodingService],
})
export class GeoModule {}
