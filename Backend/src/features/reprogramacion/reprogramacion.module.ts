import { Module } from '@nestjs/common';
import { ReprogramacionController } from './adapters/inbound/http/ReprogramacionController.js';
import { PrismaReprogramacionRepository } from './adapters/outbound/prisma/PrismaReprogramacionRepository.js';
import { REPROGRAMACION_REPOSITORY } from './application/ports/ReprogramacionRepositoryPort.js';
import { SolicitarReprogramacionUseCase } from './application/use-cases/SolicitarReprogramacionUseCase.js';
import { ResolverReprogramacionUseCase } from './application/use-cases/ResolverReprogramacionUseCase.js';
import { ListarReprogramacionesUseCase } from './application/use-cases/ListarReprogramacionesUseCase.js';
import { PrismaModule } from '../../prismaModule/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [ReprogramacionController],
  providers: [
    { provide: REPROGRAMACION_REPOSITORY, useClass: PrismaReprogramacionRepository },
    {
      provide: SolicitarReprogramacionUseCase,
      useFactory: (repo) => new SolicitarReprogramacionUseCase(repo),
      inject: [REPROGRAMACION_REPOSITORY],
    },
    {
      provide: ResolverReprogramacionUseCase,
      useFactory: (repo) => new ResolverReprogramacionUseCase(repo),
      inject: [REPROGRAMACION_REPOSITORY],
    },
    {
      provide: ListarReprogramacionesUseCase,
      useFactory: (repo) => new ListarReprogramacionesUseCase(repo),
      inject: [REPROGRAMACION_REPOSITORY],
    },
  ],
})
export class ReprogramacionHexModule {}