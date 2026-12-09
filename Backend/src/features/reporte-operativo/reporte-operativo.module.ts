import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prismaModule/prisma.module.js';
import { ReporteController } from './adapters/inbound/http/ReporteController.js';
import { PrismaReporteRepository } from './adapters/outbound/prisma/PrismaReporteRepository.js';
import {
  REPORTE_REPOSITORY,
  type ReporteRepositoryPort,
} from './application/ports/ReporteRepositoryPort.js';
import { CompararReprogramadoresUseCase } from './application/use-cases/CompararReprogramadoresUseCase.js';
import { CompararRutasUseCase } from './application/use-cases/CompararRutasUseCase.js';
import { ListarRutasPorCentroUseCase } from './application/use-cases/ListarRutasPorCentroUseCase.js';
import { ListarRutasValidadasUseCase } from './application/use-cases/ListarRutasValidadasUseCase.js';
import { ObtenerPedidosPorTipoUrgenciaUseCase } from './application/use-cases/ObtenerPedidosPorTipoUrgenciaUseCase.js';
import { ObtenerRendimientoRepartidoresUseCase } from './application/use-cases/ObtenerRendimientoRepartidoresUseCase.js';
import { ObtenerTopIncumplimientoUseCase } from './application/use-cases/ObtenerTopIncumplimientoUseCase.js';

@Module({
  imports: [PrismaModule],
  controllers: [ReporteController],
  providers: [
    PrismaReporteRepository,
    { provide: REPORTE_REPOSITORY, useExisting: PrismaReporteRepository },
    {
      provide: ListarRutasPorCentroUseCase,
      useFactory: (repo: ReporteRepositoryPort) =>
        new ListarRutasPorCentroUseCase(repo),
      inject: [REPORTE_REPOSITORY],
    },
    {
      provide: ObtenerPedidosPorTipoUrgenciaUseCase,
      useFactory: (repo: ReporteRepositoryPort) =>
        new ObtenerPedidosPorTipoUrgenciaUseCase(repo),
      inject: [REPORTE_REPOSITORY],
    },
    {
      provide: ListarRutasValidadasUseCase,
      useFactory: (repo: ReporteRepositoryPort) =>
        new ListarRutasValidadasUseCase(repo),
      inject: [REPORTE_REPOSITORY],
    },
    {
      provide: CompararRutasUseCase,
      useFactory: (repo: ReporteRepositoryPort) =>
        new CompararRutasUseCase(repo),
      inject: [REPORTE_REPOSITORY],
    },
    {
      provide: ObtenerRendimientoRepartidoresUseCase,
      useFactory: (repo: ReporteRepositoryPort) =>
        new ObtenerRendimientoRepartidoresUseCase(repo),
      inject: [REPORTE_REPOSITORY],
    },
    {
      provide: ObtenerTopIncumplimientoUseCase,
      useFactory: (repo: ReporteRepositoryPort) =>
        new ObtenerTopIncumplimientoUseCase(repo),
      inject: [REPORTE_REPOSITORY],
    },
    {
      provide: CompararReprogramadoresUseCase,
      useFactory: (repo: ReporteRepositoryPort) =>
        new CompararReprogramadoresUseCase(repo),
      inject: [REPORTE_REPOSITORY],
    },
  ],
})
export class ReporteOperativoHexModule {}
