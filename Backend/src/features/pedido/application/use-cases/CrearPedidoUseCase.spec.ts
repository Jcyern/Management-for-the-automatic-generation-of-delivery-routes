import { ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AccesoDenegado,
  ReglaDeNegocioViolada,
  UbicacionNoResuelta,
} from '../../../../shared/domain/DomainError.js';
import { Pedido, type PedidoParams } from '../../domain/Pedido.js';
import { DUPLICATE_PEDIDO_MESSAGE } from '../../domain/PedidoMessages.js';
import type { ContextoPedido } from '../dto/PedidoDtos.js';
import { CrearPedidoUseCase } from './CrearPedidoUseCase.js';

const repo = vi.hoisted(() => ({
  guardar: vi.fn(),
  buscarPorId: vi.fn(),
  findDuplicate: vi.fn(),
  listar: vi.fn(),
  eliminar: vi.fn(),
}));

const geocodificacion = vi.hoisted(() => ({
  geocodificar: vi.fn(),
}));

const centros = vi.hoisted(() => ({
  puedeCrearPedidos: vi.fn(),
  zonaPerteneceAlCentro: vi.fn(),
}));

function pedidoPersistido(overrides: Partial<PedidoParams> = {}): Pedido {
  return Pedido.rehidratar({
    id: 1,
    prioridad: 'baja',
    tipoEntrega: 'paqueteria',
    fechaPrevista: new Date('2026-01-01T00:00:00.000Z'),
    fechaEntrega: null,
    estado: 'pendiente',
    destinatario: 'Ana Pérez',
    direccion: 'Calle 23 #10',
    coordenadas: { latitud: 23.1, longitud: -82.4 },
    idParada: null,
    idCentro: 1,
    idCoordinador: 2,
    idRuta: null,
    idZona: 3,
    centro: {
      id: 1,
      nombre: 'Centro Norte',
      programaLogistico: 'Programa',
      direccion: null,
      latitud: null,
      longitud: null,
    },
    coordinador: {
      idUser: 2,
      nombre: 'Coordinador',
      especialidad: 'LOGISTICO',
    },
    ...overrides,
  });
}

function pedidoGuardado(): Pedido {
  expect(repo.guardar).toHaveBeenCalledTimes(1);
  return repo.guardar.mock.calls[0]![0]! as Pedido;
}

const input = {
  destinatario: 'Ana Pérez',
  direccion: 'Calle 23 #10',
  idCentro: 1,
  idZona: 3,
  idParada: 4,
};

const contexto: ContextoPedido = { idCoordinador: 2, esAdmin: false };
const ahora = new Date('2026-11-30T12:00:00.000Z');

describe('CrearPedidoUseCase', () => {
  let useCase: CrearPedidoUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    centros.puedeCrearPedidos.mockResolvedValue(true);
    centros.zonaPerteneceAlCentro.mockResolvedValue(true);
    repo.findDuplicate.mockResolvedValue(null);
    repo.guardar.mockResolvedValue(pedidoPersistido());
    useCase = new CrearPedidoUseCase(
      repo as any,
      geocodificacion as any,
      centros as any,
      () => ahora,
    );
  });

  it('geocodifica y guarda las coordenadas', async () => {
    geocodificacion.geocodificar.mockResolvedValue({
      latitud: 23.1,
      longitud: -82.4,
    });

    const resultado = await useCase.execute(input, contexto);

    expect(geocodificacion.geocodificar).toHaveBeenCalledWith(input.direccion);
    expect(repo.guardar).toHaveBeenCalledTimes(1);
    const guardado = pedidoGuardado();
    expect(guardado.coordenadas).toEqual({ latitud: 23.1, longitud: -82.4 });
    expect(guardado.idParada).toBe(4);
    expect(guardado.idCoordinador).toBe(contexto.idCoordinador);
    expect(guardado.prioridad).toBe('baja');
    expect(guardado.fechaPrevista?.toISOString()).toBe(
      '2026-12-02T12:00:00.000Z',
    );
    expect(guardado.estado).toBe('pendiente');
    expect(guardado.fechaEntrega).toBeNull();
    expect(resultado.id).toBe(1);
  });

  it('rechaza duplicados antes de geocodificar y persistir', async () => {
    repo.findDuplicate.mockResolvedValue(pedidoPersistido());

    const ejecucion = useCase.execute(input, contexto);
    await expect(ejecucion).rejects.toBeInstanceOf(ConflictException);
    await expect(ejecucion).rejects.toThrow(DUPLICATE_PEDIDO_MESSAGE);

    expect(repo.findDuplicate).toHaveBeenCalledWith({
      idCentro: input.idCentro,
      idZona: input.idZona,
      direccion: input.direccion,
      destinatario: input.destinatario,
      tipoEntrega: 'paqueteria',
      prioridad: 'baja',
      fechaPrevista: new Date('2026-12-02T12:00:00.000Z'),
    });
    expect(geocodificacion.geocodificar).not.toHaveBeenCalled();
    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('calcula la fecha prevista según la prioridad urgente', async () => {
    geocodificacion.geocodificar.mockResolvedValue({
      latitud: 23.1,
      longitud: -82.4,
    });

    await useCase.execute({ ...input, prioridad: 'urgente' }, contexto);

    const guardado = pedidoGuardado();
    expect(guardado.prioridad).toBe('urgente');
    expect(guardado.fechaPrevista?.toISOString()).toBe(
      '2026-11-30T14:00:00.000Z',
    );
  });

  it('respeta la fecha prevista enviada por el cliente', async () => {
    geocodificacion.geocodificar.mockResolvedValue({
      latitud: 23.1,
      longitud: -82.4,
    });
    const fechaPrevista = new Date('2026-12-05T09:30:00.000Z');

    await useCase.execute({ ...input, fechaPrevista }, contexto);

    const guardado = pedidoGuardado();
    expect(guardado.fechaPrevista).toEqual(fechaPrevista);
  });

  it('ignora los segundos al comparar y guardar la fecha prevista', async () => {
    geocodificacion.geocodificar.mockResolvedValue({
      latitud: 23.1,
      longitud: -82.4,
    });
    const fechaPrevista = new Date('2026-12-05T09:30:58.517Z');

    await useCase.execute({ ...input, fechaPrevista }, contexto);

    expect(repo.findDuplicate).toHaveBeenCalledWith({
      idCentro: input.idCentro,
      idZona: input.idZona,
      direccion: input.direccion,
      destinatario: input.destinatario,
      tipoEntrega: 'paqueteria',
      prioridad: 'baja',
      fechaPrevista: new Date('2026-12-05T09:30:00.000Z'),
    });
    expect(pedidoGuardado().fechaPrevista).toEqual(
      new Date('2026-12-05T09:30:00.000Z'),
    );
  });

  it('normaliza espacios en destinatario y dirección antes de comparar', async () => {
    geocodificacion.geocodificar.mockResolvedValue({
      latitud: 23.1,
      longitud: -82.4,
    });

    await useCase.execute(
      {
        ...input,
        destinatario: '  Ana   Pérez ',
        direccion: '  Calle   23 #10 ',
      },
      contexto,
    );

    expect(repo.findDuplicate).toHaveBeenCalledWith(
      expect.objectContaining({
        destinatario: 'Ana Pérez',
        direccion: 'Calle 23 #10',
      }),
    );
  });

  it('guarda idParada en null cuando no se envía', async () => {
    geocodificacion.geocodificar.mockResolvedValue({
      latitud: 23.1,
      longitud: -82.4,
    });

    const { idParada: _idParada, ...sinParada } = input;
    await useCase.execute(sinParada, contexto);

    const guardado = pedidoGuardado();
    expect(guardado.idParada).toBeNull();
  });

  it('rechaza la creación si no se resuelven coordenadas', async () => {
    geocodificacion.geocodificar.mockResolvedValue(null);

    await expect(useCase.execute(input, contexto)).rejects.toBeInstanceOf(
      UbicacionNoResuelta,
    );
    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('rechaza centros no autorizados antes de geocodificar', async () => {
    centros.puedeCrearPedidos.mockResolvedValue(false);

    await expect(useCase.execute(input, contexto)).rejects.toBeInstanceOf(
      AccesoDenegado,
    );
    expect(geocodificacion.geocodificar).not.toHaveBeenCalled();
    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('rechaza a los administradores porque no pueden crear pedidos', async () => {
    await expect(
      useCase.execute(input, { idCoordinador: 9, esAdmin: true }),
    ).rejects.toBeInstanceOf(AccesoDenegado);

    expect(centros.puedeCrearPedidos).not.toHaveBeenCalled();
    expect(geocodificacion.geocodificar).not.toHaveBeenCalled();
    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('rechaza zonas que no pertenecen al centro', async () => {
    centros.zonaPerteneceAlCentro.mockResolvedValue(false);

    await expect(useCase.execute(input, contexto)).rejects.toBeInstanceOf(
      ReglaDeNegocioViolada,
    );
    expect(geocodificacion.geocodificar).not.toHaveBeenCalled();
    expect(repo.guardar).not.toHaveBeenCalled();
  });
});
