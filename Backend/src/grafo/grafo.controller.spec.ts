import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CaminoMasCortoUseCase } from './application/use-cases/CaminoMasCortoUseCase.js';
import { RutasAlternativasUseCase } from './application/use-cases/RutasAlternativasUseCase.js';
import { GrafoController } from './grafo.controller.js';

const caminoMasCorto = vi.fn();
const rutasAlternativas = vi.fn();

describe('GrafoController', () => {
  let controller: GrafoController;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GrafoController],
      providers: [
        {
          provide: CaminoMasCortoUseCase,
          useValue: { execute: caminoMasCorto },
        },
        {
          provide: RutasAlternativasUseCase,
          useValue: { execute: rutasAlternativas },
        },
      ],
    }).compile();
    controller = module.get(GrafoController);
  });

  it('delega el camino mas corto al caso de uso', async () => {
    caminoMasCorto.mockResolvedValue({
      zonas: [1],
      distanciaKm: 0,
      tiempoMin: 0,
      costo: 0,
      saltos: 0,
    });

    await controller.caminoMasCorto(1, {
      destinoId: 2,
      criterio: 'distancia',
    });

    expect(caminoMasCorto).toHaveBeenCalledWith(1, 2, 'distancia');
  });

  it('delega las rutas alternativas al caso de uso', async () => {
    rutasAlternativas.mockResolvedValue([]);

    await controller.rutasAlternativas(1, {
      destinoId: 2,
      criterio: 'tiempo',
      limite: 3,
    });

    expect(rutasAlternativas).toHaveBeenCalledWith(1, 2, 'tiempo', 3);
  });
});
