import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Neo4jService } from '../../../../neo4j/neo4j.service.js';
import { Neo4jGrafoRepository } from './Neo4jGrafoRepository.js';

const read = vi.fn();

describe('Neo4jGrafoRepository', () => {
  let repository: Neo4jGrafoRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        Neo4jGrafoRepository,
        { provide: Neo4jService, useValue: { read } },
      ],
    }).compile();
    repository = module.get(Neo4jGrafoRepository);
  });

  it('devuelve el camino mas corto con distancia y tiempo', async () => {
    read.mockResolvedValue([
      {
        zonas: [1, 5, 2],
        distanciaKm: 11,
        tiempoMin: 27,
        costo: 11,
        saltos: 2,
      },
    ]);

    const resultado = await repository.caminoMasCorto(1, 2, 'distancia');

    expect(resultado).toEqual({
      zonas: [1, 5, 2],
      distanciaKm: 11,
      tiempoMin: 27,
      costo: 11,
      saltos: 2,
    });
    expect(read).toHaveBeenCalledWith(
      expect.stringContaining('apoc.algo.dijkstra'),
      {
        origen: 1,
        destino: 2,
      },
    );
  });

  it('devuelve ambas metricas aunque el criterio sea tiempo', async () => {
    read.mockResolvedValue([
      {
        zonas: [1, 5, 2],
        distanciaKm: 11,
        tiempoMin: 27,
        costo: 27,
        saltos: 2,
      },
    ]);

    const resultado = await repository.caminoMasCorto(1, 2, 'tiempo');

    expect(resultado).not.toBeNull();
    expect(resultado?.distanciaKm).toBe(11);
    expect(resultado?.tiempoMin).toBe(27);
    expect(resultado?.costo).toBe(27);
    expect(read.mock.calls[0]![0]).toContain("'tiempoMin'");
  });

  it('devuelve null si no hay camino', async () => {
    read.mockResolvedValue([]);

    await expect(
      repository.caminoMasCorto(1, 99, 'distancia'),
    ).resolves.toBeNull();
  });

  it('devuelve alternativas con distancia y tiempo', async () => {
    read.mockResolvedValue([
      {
        zonas: [1, 5, 2],
        distanciaKm: 11,
        tiempoMin: 27,
        costo: 11,
        saltos: 2,
      },
      {
        zonas: [1, 5, 6, 2],
        distanciaKm: 13,
        tiempoMin: 32,
        costo: 13,
        saltos: 3,
      },
    ]);

    const resultado = await repository.rutasAlternativas(1, 2, 'distancia', 3);

    expect(resultado).toHaveLength(2);
    expect(resultado[0]).toEqual({
      zonas: [1, 5, 2],
      distanciaKm: 11,
      tiempoMin: 27,
      costo: 11,
      saltos: 2,
    });
  });

  it('devuelve una lista vacia si no hay alternativas', async () => {
    read.mockResolvedValue([]);

    await expect(
      repository.rutasAlternativas(1, 99, 'distancia', 3),
    ).resolves.toEqual([]);
  });

  it('limita el maximo de rutas alternativas a 10', async () => {
    read.mockResolvedValue([
      {
        zonas: [1, 5, 2],
        distanciaKm: 11,
        tiempoMin: 27,
        costo: 11,
        saltos: 2,
      },
    ]);

    await repository.rutasAlternativas(1, 2, 'distancia', 99);

    expect(read.mock.calls[0]![0]).toContain('LIMIT 10');
  });

});
