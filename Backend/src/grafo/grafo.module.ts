import { Module } from '@nestjs/common';
import { Neo4jGrafoRepository } from './adapters/outbound/neo4j/Neo4jGrafoRepository.js';
import type { GrafoRepositoryPort } from './application/ports/GrafoRepositoryPort.js';
import { GRAFO_REPOSITORY } from './application/ports/GrafoRepositoryPort.js';
import { CaminoMasCortoUseCase } from './application/use-cases/CaminoMasCortoUseCase.js';
import { RutasAlternativasUseCase } from './application/use-cases/RutasAlternativasUseCase.js';
import { GrafoController } from './grafo.controller.js';

@Module({
  controllers: [GrafoController],
  providers: [
    Neo4jGrafoRepository,
    { provide: GRAFO_REPOSITORY, useExisting: Neo4jGrafoRepository },
    {
      provide: CaminoMasCortoUseCase,
      useFactory: (repo: GrafoRepositoryPort) =>
        new CaminoMasCortoUseCase(repo),
      inject: [GRAFO_REPOSITORY],
    },
    {
      provide: RutasAlternativasUseCase,
      useFactory: (repo: GrafoRepositoryPort) =>
        new RutasAlternativasUseCase(repo),
      inject: [GRAFO_REPOSITORY],
    },
  ],
  exports: [GRAFO_REPOSITORY],
})
export class GrafoModule {}
