import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { PrismaService } from '../../prismaModule/prisma.service.js';
import { PrismaRutaReporteAdapter } from './adapters/outbound/prisma/PrismaRutaReporteAdapter.js';
import { RUTA_REPORTE_PORT } from './application/ports/RutaReportePort.js';
import { CrearReporteUseCase } from './application/use-cases/CrearReporteUseCase.js';
import { ReporteHexModule } from './reporte.module.js';

describe('ReporteHexModule', () => {
  it('resuelve el puerto de asignación de ruta y el caso de uso de creación', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ReporteHexModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();

    expect(moduleRef.get(RUTA_REPORTE_PORT)).toBeInstanceOf(
      PrismaRutaReporteAdapter,
    );
    expect(moduleRef.get(CrearReporteUseCase)).toBeInstanceOf(
      CrearReporteUseCase,
    );
  });
});
