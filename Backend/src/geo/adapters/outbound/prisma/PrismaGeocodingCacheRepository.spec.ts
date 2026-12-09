import { Test, type TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../../../prismaModule/prisma.service.js';
import { PrismaGeocodingCacheRepository } from './PrismaGeocodingCacheRepository.js';

const prisma = {
  geocodingCache: {
    findUnique: vi.fn(),
    upsert: vi.fn(),
  },
};

describe('PrismaGeocodingCacheRepository', () => {
  let repo: PrismaGeocodingCacheRepository;

  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PrismaGeocodingCacheRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repo = module.get(PrismaGeocodingCacheRepository);
  });

  it('devuelve las coordenadas cacheadas', async () => {
    prisma.geocodingCache.findUnique.mockResolvedValue({
      direccionNormalizada: 'calle 23',
      latitud: 23.1,
      longitud: -82.4,
      proveedor: 'fake',
    });

    await expect(repo.buscar('calle 23')).resolves.toEqual({
      latitud: 23.1,
      longitud: -82.4,
    });
    expect(prisma.geocodingCache.findUnique).toHaveBeenCalledWith({
      where: { direccionNormalizada: 'calle 23' },
    });
  });

  it('devuelve null si la dirección no está cacheada', async () => {
    prisma.geocodingCache.findUnique.mockResolvedValue(null);

    await expect(repo.buscar('calle 23')).resolves.toBeNull();
  });

  it('guarda las coordenadas con upsert', async () => {
    prisma.geocodingCache.upsert.mockResolvedValue({});

    await repo.guardar({
      direccionNormalizada: 'calle 23',
      latitud: 23.1,
      longitud: -82.4,
      proveedor: 'fake',
    });

    expect(prisma.geocodingCache.upsert).toHaveBeenCalledWith({
      where: { direccionNormalizada: 'calle 23' },
      create: {
        direccionNormalizada: 'calle 23',
        latitud: 23.1,
        longitud: -82.4,
        proveedor: 'fake',
      },
      update: {
        latitud: 23.1,
        longitud: -82.4,
        proveedor: 'fake',
      },
    });
  });
});
