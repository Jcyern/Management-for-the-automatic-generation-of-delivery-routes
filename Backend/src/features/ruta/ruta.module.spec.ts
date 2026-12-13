import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { Neo4jGrafoRepository } from '../../grafo/adapters/outbound/neo4j/Neo4jGrafoRepository.js';
import { PrismaService } from '../../prismaModule/prisma.service.js';
import { GrafoCostosZonasAdapter } from './adapters/outbound/grafo/GrafoCostosZonasAdapter.js';
import { OsrmRuteoAdapter } from './adapters/outbound/osrm/OsrmRuteoAdapter.js';
import { PrismaRutaRepository } from './adapters/outbound/prisma/PrismaRutaRepository.js';
import { PrismaVehiculoRutaAdapter } from './adapters/outbound/prisma/PrismaVehiculoRutaAdapter.js';
import { COSTOS_ZONAS_PORT } from './application/ports/CostosZonasPort.js';
import { RUTEO_PORT } from './application/ports/RuteoPort.js';
import { RUTA_REPOSITORY } from './application/ports/RutaRepositoryPort.js';
import { VEHICULO_RUTA_PORT } from './application/ports/VehiculoRutaPort.js';
import { GenerarRutaUseCase } from './application/use-cases/GenerarRutaUseCase.js';
import { ObtenerGeometriaRutaUseCase } from './application/use-cases/ObtenerGeometriaRutaUseCase.js';
import { SolicitarCambioRutaUseCase } from './application/use-cases/SolicitarCambioRutaUseCase.js';
import { TerminarRutaUseCase } from './application/use-cases/TerminarRutaUseCase.js';
import { RutaHexModule } from './ruta.module.js';

describe('RutaHexModule', () => {
  it('resuelve puertos y casos de uso', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [RutaHexModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(Neo4jGrafoRepository)
      .useValue({ matrizCostos: async () => [] })
      .compile();

    expect(moduleRef.get(RUTA_REPOSITORY)).toBeInstanceOf(
      PrismaRutaRepository,
    );
    expect(moduleRef.get(COSTOS_ZONAS_PORT)).toBeInstanceOf(
      GrafoCostosZonasAdapter,
    );
    expect(moduleRef.get(RUTEO_PORT)).toBeInstanceOf(OsrmRuteoAdapter);
    expect(moduleRef.get(VEHICULO_RUTA_PORT)).toBeInstanceOf(
      PrismaVehiculoRutaAdapter,
    );
    expect(moduleRef.get(GenerarRutaUseCase)).toBeInstanceOf(
      GenerarRutaUseCase,
    );
    expect(moduleRef.get(ObtenerGeometriaRutaUseCase)).toBeInstanceOf(
      ObtenerGeometriaRutaUseCase,
    );
    expect(moduleRef.get(SolicitarCambioRutaUseCase)).toBeInstanceOf(
      SolicitarCambioRutaUseCase,
    );
    expect(moduleRef.get(TerminarRutaUseCase)).toBeInstanceOf(
      TerminarRutaUseCase,
    );
  });
});
