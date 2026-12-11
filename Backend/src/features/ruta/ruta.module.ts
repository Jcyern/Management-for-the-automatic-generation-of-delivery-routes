import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GrafoModule } from '../../grafo/grafo.module.js';
import { PrismaModule } from '../../prismaModule/prisma.module.js';
import { RutaController } from './adapters/inbound/http/RutaController.js';
import { GrafoCostosZonasAdapter } from './adapters/outbound/grafo/GrafoCostosZonasAdapter.js';
import { OsrmRuteoAdapter } from './adapters/outbound/osrm/OsrmRuteoAdapter.js';
import { PrismaRutaRepository } from './adapters/outbound/prisma/PrismaRutaRepository.js';
import { PrismaVehiculoRutaAdapter } from './adapters/outbound/prisma/PrismaVehiculoRutaAdapter.js';
import {
  COSTOS_ZONAS_PORT,
  type CostosZonasPort,
} from './application/ports/CostosZonasPort.js';
import {
  RUTEO_PORT,
  type RuteoPort,
} from './application/ports/RuteoPort.js';
import {
  RUTA_REPOSITORY,
  type RutaRepositoryPort,
} from './application/ports/RutaRepositoryPort.js';
import {
  VEHICULO_RUTA_PORT,
  type VehiculoRutaPort,
} from './application/ports/VehiculoRutaPort.js';
import { ActualizarRutaUseCase } from './application/use-cases/ActualizarRutaUseCase.js';
import { AsignarRutaUseCase } from './application/use-cases/AsignarRutaUseCase.js';
import { EliminarRutaUseCase } from './application/use-cases/EliminarRutaUseCase.js';
import { GenerarRutaUseCase } from './application/use-cases/GenerarRutaUseCase.js';
import { IniciarRutaUseCase } from './application/use-cases/IniciarRutaUseCase.js';
import { ListarMisRutasUseCase } from './application/use-cases/ListarMisRutasUseCase.js';
import { ListarRutasPorCentroUseCase } from './application/use-cases/ListarRutasPorCentroUseCase.js';
import { ListarRutasUseCase } from './application/use-cases/ListarRutasUseCase.js';
import { ObtenerGeometriaRutaUseCase } from './application/use-cases/ObtenerGeometriaRutaUseCase.js';
import { ObtenerRutaUseCase } from './application/use-cases/ObtenerRutaUseCase.js';
import { RegistrarEntregaUseCase } from './application/use-cases/RegistrarEntregaUseCase.js';
import { SolicitarCambioRutaUseCase } from './application/use-cases/SolicitarCambioRutaUseCase.js';
import { TerminarRutaUseCase } from './application/use-cases/TerminarRutaUseCase.js';
import { ValidarRutaUseCase } from './application/use-cases/ValidarRutaUseCase.js';

@Module({
  imports: [ConfigModule, PrismaModule, GrafoModule],
  controllers: [RutaController],
  providers: [
    { provide: RUTA_REPOSITORY, useClass: PrismaRutaRepository },
    { provide: COSTOS_ZONAS_PORT, useClass: GrafoCostosZonasAdapter },
    { provide: RUTEO_PORT, useClass: OsrmRuteoAdapter },
    {
      provide: VEHICULO_RUTA_PORT,
      useClass: PrismaVehiculoRutaAdapter,
    },
    {
      provide: GenerarRutaUseCase,
      useFactory: (
        repo: RutaRepositoryPort,
        costos: CostosZonasPort,
        vehiculos: VehiculoRutaPort,
        ruteo: RuteoPort,
      ) => new GenerarRutaUseCase(repo, costos, vehiculos, ruteo),
      inject: [
        RUTA_REPOSITORY,
        COSTOS_ZONAS_PORT,
        VEHICULO_RUTA_PORT,
        RUTEO_PORT,
      ],
    },
    {
      provide: ObtenerGeometriaRutaUseCase,
      useFactory: (repo: RutaRepositoryPort, ruteo: RuteoPort) =>
        new ObtenerGeometriaRutaUseCase(repo, ruteo),
      inject: [RUTA_REPOSITORY, RUTEO_PORT],
    },
    {
      provide: ListarRutasUseCase,
      useFactory: (repo: RutaRepositoryPort) => new ListarRutasUseCase(repo),
      inject: [RUTA_REPOSITORY],
    },
    {
      provide: ObtenerRutaUseCase,
      useFactory: (repo: RutaRepositoryPort) => new ObtenerRutaUseCase(repo),
      inject: [RUTA_REPOSITORY],
    },
    {
      provide: ActualizarRutaUseCase,
      useFactory: (repo: RutaRepositoryPort) => new ActualizarRutaUseCase(repo),
      inject: [RUTA_REPOSITORY],
    },
    {
      provide: EliminarRutaUseCase,
      useFactory: (repo: RutaRepositoryPort) => new EliminarRutaUseCase(repo),
      inject: [RUTA_REPOSITORY],
    },
    {
      provide: ListarRutasPorCentroUseCase,
      useFactory: (repo: RutaRepositoryPort) =>
        new ListarRutasPorCentroUseCase(repo),
      inject: [RUTA_REPOSITORY],
    },
    {
      provide: ListarMisRutasUseCase,
      useFactory: (repo: RutaRepositoryPort) => new ListarMisRutasUseCase(repo),
      inject: [RUTA_REPOSITORY],
    },
    {
      provide: AsignarRutaUseCase,
      useFactory: (
        repo: RutaRepositoryPort,
        vehiculos: VehiculoRutaPort,
      ) => new AsignarRutaUseCase(repo, vehiculos),
      inject: [RUTA_REPOSITORY, VEHICULO_RUTA_PORT],
    },
    {
      provide: ValidarRutaUseCase,
      useFactory: (repo: RutaRepositoryPort) => new ValidarRutaUseCase(repo),
      inject: [RUTA_REPOSITORY],
    },
    {
      provide: IniciarRutaUseCase,
      useFactory: (
        repo: RutaRepositoryPort,
        vehiculos: VehiculoRutaPort,
      ) => new IniciarRutaUseCase(repo, vehiculos),
      inject: [RUTA_REPOSITORY, VEHICULO_RUTA_PORT],
    },
    {
      provide: TerminarRutaUseCase,
      useFactory: (repo: RutaRepositoryPort) => new TerminarRutaUseCase(repo),
      inject: [RUTA_REPOSITORY],
    },
    {
      provide: RegistrarEntregaUseCase,
      useFactory: (repo: RutaRepositoryPort) =>
        new RegistrarEntregaUseCase(repo),
      inject: [RUTA_REPOSITORY],
    },
    {
      provide: SolicitarCambioRutaUseCase,
      useFactory: (repo: RutaRepositoryPort) =>
        new SolicitarCambioRutaUseCase(repo),
      inject: [RUTA_REPOSITORY],
    },
  ],
})
export class RutaHexModule {}
