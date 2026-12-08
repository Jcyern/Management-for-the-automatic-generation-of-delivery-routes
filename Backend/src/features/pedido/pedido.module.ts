import { Module } from '@nestjs/common';
import { GeoModule } from '../../geo/geo.module.js';
import { PrismaModule } from '../../prismaModule/prisma.module.js';
import { PedidoController } from './adapters/inbound/http/PedidoController.js';
import { GeocodingServiceAdapter } from './adapters/outbound/geo/GeocodingServiceAdapter.js';
import { PrismaCentroPedidoAdapter } from './adapters/outbound/prisma/PrismaCentroPedidoAdapter.js';
import { PrismaPedidoRepository } from './adapters/outbound/prisma/PrismaPedidoRepository.js';
import {
  PEDIDO_REPOSITORY,
  type PedidoRepositoryPort,
} from './application/ports/PedidoRepositoryPort.js';
import {
  CENTRO_PEDIDO_PORT,
  type CentroPedidoPort,
} from './application/ports/CentroPedidoPort.js';
import {
  GEOCODIFICACION_PEDIDO_PORT,
  type GeocodificacionPort,
} from './application/ports/GeocodificacionPort.js';
import { ActualizarPedidoUseCase } from './application/use-cases/ActualizarPedidoUseCase.js';
import { CrearPedidoUseCase } from './application/use-cases/CrearPedidoUseCase.js';
import { EliminarPedidoUseCase } from './application/use-cases/EliminarPedidoUseCase.js';
import { ListarCentrosPedidoUseCase } from './application/use-cases/ListarCentrosPedidoUseCase.js';
import { ListarPedidosUseCase } from './application/use-cases/ListarPedidosUseCase.js';
import { ObtenerPedidoUseCase } from './application/use-cases/ObtenerPedidoUseCase.js';

@Module({
  imports: [PrismaModule, GeoModule],
  controllers: [PedidoController],
  providers: [
    { provide: PEDIDO_REPOSITORY, useClass: PrismaPedidoRepository },
    {
      provide: GEOCODIFICACION_PEDIDO_PORT,
      useClass: GeocodingServiceAdapter,
    },
    { provide: CENTRO_PEDIDO_PORT, useClass: PrismaCentroPedidoAdapter },
    {
      provide: CrearPedidoUseCase,
      useFactory: (
        repo: PedidoRepositoryPort,
        geocodificacion: GeocodificacionPort,
        centros: CentroPedidoPort,
      ) => new CrearPedidoUseCase(repo, geocodificacion, centros),
      inject: [
        PEDIDO_REPOSITORY,
        GEOCODIFICACION_PEDIDO_PORT,
        CENTRO_PEDIDO_PORT,
      ],
    },
    {
      provide: ListarPedidosUseCase,
      useFactory: (
        repo: PedidoRepositoryPort,
        centros: CentroPedidoPort,
      ) => new ListarPedidosUseCase(repo, centros),
      inject: [PEDIDO_REPOSITORY, CENTRO_PEDIDO_PORT],
    },
    {
      provide: ListarCentrosPedidoUseCase,
      useFactory: (centros: CentroPedidoPort) =>
        new ListarCentrosPedidoUseCase(centros),
      inject: [CENTRO_PEDIDO_PORT],
    },
    {
      provide: ObtenerPedidoUseCase,
      useFactory: (
        repo: PedidoRepositoryPort,
        centros: CentroPedidoPort,
      ) => new ObtenerPedidoUseCase(repo, centros),
      inject: [PEDIDO_REPOSITORY, CENTRO_PEDIDO_PORT],
    },
    {
      provide: ActualizarPedidoUseCase,
      useFactory: (
        repo: PedidoRepositoryPort,
        geocodificacion: GeocodificacionPort,
        centros: CentroPedidoPort,
      ) => new ActualizarPedidoUseCase(repo, geocodificacion, centros),
      inject: [
        PEDIDO_REPOSITORY,
        GEOCODIFICACION_PEDIDO_PORT,
        CENTRO_PEDIDO_PORT,
      ],
    },
    {
      provide: EliminarPedidoUseCase,
      useFactory: (repo: PedidoRepositoryPort) => new EliminarPedidoUseCase(repo),
      inject: [PEDIDO_REPOSITORY],
    },
  ],
})
export class PedidoHexModule {}
