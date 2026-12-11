import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GrafoRepositoryPort } from '../ports/GrafoRepositoryPort.js';
import { CaminoMasCortoUseCase } from './CaminoMasCortoUseCase.js';
import { RutasAlternativasUseCase } from './RutasAlternativasUseCase.js';

const caminoMasCorto = vi.fn();
const rutasAlternativas = vi.fn();

function crearRepo(): GrafoRepositoryPort {
  return {
    caminoMasCorto,
    rutasAlternativas,
    matrizCostos: vi.fn(),
  };
}

describe('grafo use cases', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('devuelve el camino existente', async () => {
    const repo = crearRepo();
    const camino = {
      zonas: [1, 2],
      distanciaKm: 5,
      tiempoMin: 10,
      costo: 5,
      saltos: 1,
    };
    caminoMasCorto.mockResolvedValue(camino);

    await expect(
      new CaminoMasCortoUseCase(repo).execute(1, 2, 'distancia'),
    ).resolves.toEqual(camino);
  });

  it('lanza 404 cuando no hay camino', async () => {
    const repo = crearRepo();
    caminoMasCorto.mockResolvedValue(null);

    await expect(
      new CaminoMasCortoUseCase(repo).execute(1, 99, 'distancia'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('devuelve las alternativas existentes', async () => {
    const repo = crearRepo();
    const rutas = [
      {
        zonas: [1, 2],
        distanciaKm: 5,
        tiempoMin: 10,
        costo: 5,
        saltos: 1,
      },
    ];
    rutasAlternativas.mockResolvedValue(rutas);

    await expect(
      new RutasAlternativasUseCase(repo).execute(1, 2, 'tiempo', 3),
    ).resolves.toEqual(rutas);
  });

  it('lanza 404 cuando no hay alternativas', async () => {
    const repo = crearRepo();
    rutasAlternativas.mockResolvedValue([]);

    await expect(
      new RutasAlternativasUseCase(repo).execute(1, 99, 'tiempo', 3),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
