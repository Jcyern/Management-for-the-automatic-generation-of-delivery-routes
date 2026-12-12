import { ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AccesoDenegado,
  RecursoNoEncontrado,
  ReglaDeNegocioViolada,
  UbicacionNoResuelta,
} from '../../../../shared/domain/DomainError.js';
import { Pedido, type PedidoParams } from '../../domain/Pedido.js';
import { DUPLICATE_PEDIDO_MESSAGE } from '../../domain/PedidoMessages.js';
import type { ContextoPedido } from '../dto/PedidoDtos.js';
import { ActualizarPedidoUseCase } from './ActualizarPedidoUseCase.js';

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

const contexto: ContextoPedido = { idCoordinador: 2, esAdmin: false };
const ahora = new Date('2026-11-30T15:00:00.000Z');

describe('ActualizarPedidoUseCase', () => {
  let useCase: ActualizarPedidoUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    centros.puedeCrearPedidos.mockResolvedValue(true);
    centros.zonaPerteneceAlCentro.mockResolvedValue(true);
    repo.buscarPorId.mockResolvedValue(pedidoPersistido());
    repo.findDuplicate.mockResolvedValue(null);
    repo.guardar.mockImplementation(async (pedido: Pedido) => pedido);
    useCase = new ActualizarPedidoUseCase(
      repo as any,
      geocodificacion as any,
      centros as any,
      () => ahora,
    );
  });

  it('vuelve a geocodificar y actualiza coordenadas al cambiar la dirección', async () => {
    geocodificacion.geocodificar.mockResolvedValue({
      latitud: 23.2,
      longitud: -82.5,
    });

    await useCase.execute(1, { direccion: 'Calle 25 #12' }, contexto);

    expect(geocodificacion.geocodificar).toHaveBeenCalledWith('Calle 25 #12');
    const guardado = pedidoGuardado();
    expect(guardado.direccion).toBe('Calle 25 #12');
    expect(guardado.coordenadas).toEqual({ latitud: 23.2, longitud: -82.5 });
  });

  it('rechaza la actualización si la nueva dirección no se puede geocodificar', async () => {
    geocodificacion.geocodificar.mockResolvedValue(null);

    await expect(
      useCase.execute(1, { direccion: 'Dirección rara' }, contexto),
    ).rejects.toBeInstanceOf(UbicacionNoResuelta);
    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('no geocodifica si la dirección no cambia', async () => {
    await useCase.execute(1, { prioridad: 'urgente' }, contexto);

    expect(geocodificacion.geocodificar).not.toHaveBeenCalled();
    const guardado = pedidoGuardado();
    expect(guardado.coordenadas).toEqual({ latitud: 23.1, longitud: -82.4 });
    expect(guardado.prioridad).toBe('urgente');
  });

  it('falla con 404 de dominio si el pedido no existe', async () => {
    repo.buscarPorId.mockResolvedValue(null);

    await expect(
      useCase.execute(99, { prioridad: 'urgente' }, contexto),
    ).rejects.toBeInstanceOf(RecursoNoEncontrado);
    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('rechaza actualizar pedidos de centros no autorizados', async () => {
    centros.puedeCrearPedidos.mockResolvedValue(false);

    await expect(
      useCase.execute(1, { prioridad: 'urgente' }, contexto),
    ).rejects.toBeInstanceOf(AccesoDenegado);
    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('rechaza mover el pedido a un centro no autorizado', async () => {
    centros.puedeCrearPedidos.mockImplementation(
      async (idCentro: number) => idCentro === 1,
    );

    await expect(
      useCase.execute(1, { idCentro: 2 }, contexto),
    ).rejects.toBeInstanceOf(AccesoDenegado);
    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('rechaza cambiar a una zona que no pertenece al centro', async () => {
    centros.zonaPerteneceAlCentro.mockResolvedValue(false);

    await expect(
      useCase.execute(1, { idZona: 4 }, contexto),
    ).rejects.toBeInstanceOf(ReglaDeNegocioViolada);
    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('rechaza un pedido duplicado antes de persistir', async () => {
    repo.findDuplicate.mockResolvedValue(pedidoPersistido({ id: 2 }));

    const ejecucion = useCase.execute(
      1,
      { destinatario: 'Luis Gómez' },
      contexto,
    );
    await expect(ejecucion).rejects.toBeInstanceOf(ConflictException);
    await expect(ejecucion).rejects.toThrow(DUPLICATE_PEDIDO_MESSAGE);

    expect(repo.findDuplicate).toHaveBeenCalledWith({
      idCentro: 1,
      idZona: 3,
      direccion: 'Calle 23 #10',
      destinatario: 'Luis Gómez',
      tipoEntrega: 'paqueteria',
      prioridad: 'baja',
      fechaPrevista: new Date('2026-01-01T00:00:00.000Z'),
    });
    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('ignora el propio pedido al comprobar duplicados', async () => {
    repo.findDuplicate.mockResolvedValue(pedidoPersistido({ id: 1 }));

    await useCase.execute(1, { prioridad: 'urgente' }, contexto);

    expect(repo.findDuplicate).toHaveBeenCalledWith({
      idCentro: 1,
      idZona: 3,
      direccion: 'Calle 23 #10',
      destinatario: 'Ana Pérez',
      tipoEntrega: 'paqueteria',
      prioridad: 'urgente',
      fechaPrevista: new Date('2026-01-01T00:00:00.000Z'),
    });
    expect(repo.guardar).toHaveBeenCalledTimes(1);
  });

  it('trunca la fecha al minuto al actualizar', async () => {
    const fechaPrevista = new Date('2026-11-30T15:00:45.900Z');

    await useCase.execute(1, { fechaPrevista }, contexto);

    expect(pedidoGuardado().fechaPrevista).toEqual(
      new Date('2026-11-30T15:00:00.000Z'),
    );
  });

  it('conserva los segundos si la fecha no se envía', async () => {
    const fechaPrevista = new Date('2026-01-01T00:00:45.900Z');
    repo.buscarPorId.mockResolvedValue(pedidoPersistido({ fechaPrevista }));

    await useCase.execute(1, { destinatario: 'Ana Pérez' }, contexto);

    expect(pedidoGuardado().fechaPrevista).toEqual(fechaPrevista);
  });

  it('registra la fecha de entrega al marcar el pedido como entregado', async () => {
    await useCase.execute(1, { estado: 'entregado' }, contexto);

    const guardado = pedidoGuardado();
    expect(guardado.estado).toBe('entregado');
    expect(guardado.fechaEntrega).toEqual(ahora);
  });

  it('conserva la fecha de entrega si el pedido ya estaba entregado', async () => {
    const fechaEntrega = new Date('2026-11-29T10:00:00.000Z');
    repo.buscarPorId.mockResolvedValue(
      pedidoPersistido({ estado: 'entregado', fechaEntrega }),
    );

    await useCase.execute(1, { estado: 'entregado' }, contexto);

    expect(pedidoGuardado().fechaEntrega).toEqual(fechaEntrega);
  });

  it('limpia la fecha de entrega al salir del estado entregado', async () => {
    repo.buscarPorId.mockResolvedValue(
      pedidoPersistido({
        estado: 'entregado',
        fechaEntrega: new Date('2026-11-29T10:00:00.000Z'),
      }),
    );

    await useCase.execute(1, { estado: 'en_ruta' }, contexto);

    expect(pedidoGuardado().fechaEntrega).toBeNull();
  });
});
