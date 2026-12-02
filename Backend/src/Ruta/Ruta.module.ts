import { Module } from '@nestjs/common';
import { GrafoModule } from '../grafo/grafo.module.js';
import { RutaController } from './Ruta.controller.js';
import { RutaService } from './Ruta.service.js';
import {
  PrismaRutaRepository,
} from '../features/ruta/adapters/outbound/prisma/PrismaRutaRepository.js';
import {
  RUTA_REPOSITORY,
  type RutaRepositoryPort,
} from '../features/ruta/application/ports/RutaRepositoryPort.js';
import { AsignarRutaUseCase } from '../features/ruta/application/use-cases/AsignarRutaUseCase.js';
import { ValidarRutaUseCase } from '../features/ruta/application/use-cases/ValidarRutaUseCase.js';

@Module({
  imports: [GrafoModule],
  controllers: [RutaController],
  providers: [
    RutaService,
    { provide: RUTA_REPOSITORY, useClass: PrismaRutaRepository },
    {
      provide: AsignarRutaUseCase,
      useFactory: (repo: RutaRepositoryPort) => new AsignarRutaUseCase(repo),
      inject: [RUTA_REPOSITORY],
    },
    {
      provide: ValidarRutaUseCase,
      useFactory: (repo: RutaRepositoryPort) => new ValidarRutaUseCase(repo),
      inject: [RUTA_REPOSITORY],
    },
  ],
})
export class RutaModule {}
