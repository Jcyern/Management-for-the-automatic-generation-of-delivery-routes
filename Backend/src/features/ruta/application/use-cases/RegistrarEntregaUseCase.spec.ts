import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RegistrarEntregaUseCase } from './RegistrarEntregaUseCase.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';
import type { ParadaParaEntrega } from '../../domain/ruta.types.js';

describe('RegistrarEntregaUseCase', () => {
  let useCase: RegistrarEntregaUseCase;
  const obtenerParadaParaEntrega = vi.fn();
  const registrarEntrega = vi.fn();
  const buscarPorId = vi.fn();

  const paradaBase: ParadaParaEntrega = {
    idRuta: 1,
    estadoRuta: 'En_Curso',
    idRepartidorAsignado: 5,
    parada: {
      id: 10,
      estadoEjecucion: 'Pendiente',
      pedidos: [100, 101],
    },
  };

  beforeEach(() => {
    vi.resetAllMocks();
    useCase = new RegistrarEntregaUseCase({
      obtenerParadaParaEntrega,
      registrarEntrega,
      buscarPorId,
    } as unknown as RutaRepositoryPort);
  });

  it('registra la entrega y actualiza parada y pedidos', async () => {
    obtenerParadaParaEntrega.mockResolvedValue(paradaBase);
    registrarEntrega.mockResolvedValue({ id: 1, paradas: [] });

    const ruta = await useCase.execute(
      1,
      10,
      { estado: 'Entregado', observacion: '  Recibido  ' },
      5,
    );

    expect(registrarEntrega).toHaveBeenCalledWith({
      idRuta: 1,
      idParada: 10,
      estado: 'Entregado',
      fechaEntrega: expect.any(Date),
      observacion: 'Recibido',
    });
    expect(ruta).toEqual({ id: 1, paradas: [] });
  });

  it('rechaza una parada inexistente en la ruta', async () => {
    obtenerParadaParaEntrega.mockResolvedValue(null);

    await expect(
      useCase.execute(1, 99, { estado: 'Entregado' }, 5),
    ).rejects.toThrow('Parada 99 no encontrada');
  });

  it('rechaza rutas que no están En_Curso', async () => {
    obtenerParadaParaEntrega.mockResolvedValue({
      ...paradaBase,
      estadoRuta: 'Pendiente',
    });

    await expect(
      useCase.execute(1, 10, { estado: 'Entregado' }, 5),
    ).rejects.toThrow('La ruta no está En_Curso.');
    expect(registrarEntrega).not.toHaveBeenCalled();
  });

  it('rechaza rutas asignadas a otro repartidor', async () => {
    obtenerParadaParaEntrega.mockResolvedValue(paradaBase);

    await expect(
      useCase.execute(1, 10, { estado: 'Entregado' }, 8),
    ).rejects.toThrow('Esta ruta no está asignada a ti.');
    expect(registrarEntrega).not.toHaveBeenCalled();
  });

  it('es idempotente cuando se repite el mismo resultado', async () => {
    obtenerParadaParaEntrega.mockResolvedValue({
      ...paradaBase,
      parada: { ...paradaBase.parada, estadoEjecucion: 'Visitada' },
    });
    buscarPorId.mockResolvedValue({ id: 1, paradas: [] });

    const ruta = await useCase.execute(
      1,
      10,
      { estado: 'Entregado' },
      5,
    );

    expect(registrarEntrega).not.toHaveBeenCalled();
    expect(buscarPorId).toHaveBeenCalledWith(1);
    expect(ruta).toEqual({ id: 1, paradas: [] });
  });

  it('rechaza un resultado contradictorio', async () => {
    obtenerParadaParaEntrega.mockResolvedValue({
      ...paradaBase,
      parada: { ...paradaBase.parada, estadoEjecucion: 'Fallida' },
    });

    await expect(
      useCase.execute(1, 10, { estado: 'Entregado' }, 5),
    ).rejects.toThrow('La parada ya tiene un resultado de entrega diferente.');
    expect(registrarEntrega).not.toHaveBeenCalled();
  });

  it('rechaza paradas sin pedidos asociados', async () => {
    obtenerParadaParaEntrega.mockResolvedValue({
      ...paradaBase,
      parada: { ...paradaBase.parada, pedidos: [] },
    });

    await expect(
      useCase.execute(1, 10, { estado: 'Entregado' }, 5),
    ).rejects.toThrow('La parada no tiene pedidos asociados.');
  });

  it('rechaza una fecha de entrega inválida', async () => {
    obtenerParadaParaEntrega.mockResolvedValue(paradaBase);

    await expect(
      useCase.execute(
        1,
        10,
        { estado: 'Entregado', fechaEntrega: 'no-es-fecha' },
        5,
      ),
    ).rejects.toThrow('La fecha de entrega no es válida.');
    expect(registrarEntrega).not.toHaveBeenCalled();
  });
});
