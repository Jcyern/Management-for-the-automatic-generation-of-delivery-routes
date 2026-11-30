import { Module } from '@nestjs/common';
import { GrafoModule } from '../grafo/grafo.module.js';
import { RutaController } from './Ruta.controller.js';
import { RutaService } from './Ruta.service.js';
import { RUTA_REPOSITORY } from './application/ports/RutaRepositoryPort.js';
import { PrismaRutaRepository } from './adapters/outbound/prisma/PrismaRutaRepository.js';

@Module({
  imports: [GrafoModule],
  controllers: [RutaController],
  providers: [
    RutaService,
    { provide: RUTA_REPOSITORY, useClass: PrismaRutaRepository },
  ],
})
export class RutaModule {}