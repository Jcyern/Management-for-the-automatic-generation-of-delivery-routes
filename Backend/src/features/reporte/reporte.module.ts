import { Module } from '@nestjs/common';
import { ReporteController } from './adapters/inbound/http/ReporteController.js';
import { PrismaReporteRepository } from './adapters/outbound/prisma/PrismaReporteRepository.js';
import { PrismaReporteQueryAdapter } from './adapters/outbound/prisma/PrismaQueryAdapter.js';
import { REPORTE_REPOSITORY } from './application/ports/ReporteRepositoryPort.js';
import { REPORTE_QUERY_PORT } from './application/ports/ReporteQueryPort.js';
import { CrearReporteUseCase } from './application/use-cases/CrearReporteUseCase.js';
import { GenerarReportesAnaliticosUseCase } from './application/use-cases/GenerarReportesAnaliticosUseCase.js';
import { ListarReportesUseCase } from './application/use-cases/ListarReportesUseCase.js';
import { ObtenerReporteUseCase } from './application/use-cases/ObtenerReporteUseCase.js';
import { PrismaModule } from '../../prismaModule/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [ReporteController],
  providers: [
    { provide: REPORTE_REPOSITORY, useClass: PrismaReporteRepository },
    { provide: REPORTE_QUERY_PORT, useClass: PrismaReporteQueryAdapter },
    {
      provide: CrearReporteUseCase,
      useFactory: (repo) => new CrearReporteUseCase(repo),
      inject: [REPORTE_REPOSITORY],
    },
    {
      provide: GenerarReportesAnaliticosUseCase,
      useFactory: (queryPort) => new GenerarReportesAnaliticosUseCase(queryPort),
      inject: [REPORTE_QUERY_PORT],
    },
    
    {
      provide: ListarReportesUseCase,
      useFactory: (repo) => new ListarReportesUseCase(repo),
      inject: [REPORTE_REPOSITORY],
    },
    {
      provide: ObtenerReporteUseCase,
      useFactory: (repo) => new ObtenerReporteUseCase(repo),
      inject: [REPORTE_REPOSITORY],
    },
  ],
})
export class ReporteHexModule {}