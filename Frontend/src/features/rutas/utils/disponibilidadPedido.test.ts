import { describe, expect, it } from 'vitest';
import type { Pedido } from '../../pedidos/types/pedido';
import {
  coincideFiltroDisponibilidad,
  obtenerDisponibilidadPedido,
  pedidoDisponibleParaRuta,
} from './disponibilidadPedido';

function buildPedido(overrides: Partial<Pedido> = {}): Pedido {
  return {
    id: '1',
    centroId: 1,
    centroNombre: 'Centro Habana',
    zonaId: 3,
    tipoEntrega: 'paqueteria',
    prioridad: 'media',
    estado: 'pendiente',
    idRuta: null,
    direccion: 'Calle 23 #10',
    destinatario: 'Ana Pérez',
    idCoordinador: 2,
    creadoPor: 'Coordinador',
    fechaPrevista: '2026-01-01T00:00:00.000Z',
    fechaEntrega: null,
    latitud: null,
    longitud: null,
    ...overrides,
  };
}

describe('disponibilidadPedido', () => {
  it('marks a pending unassigned order as available', () => {
    const pedido = buildPedido();

    expect(pedidoDisponibleParaRuta(pedido)).toBe(true);
    expect(obtenerDisponibilidadPedido(pedido)).toBe('Disponible');
  });

  it('marks an order assigned to another route as unavailable', () => {
    const pedido = buildPedido({ idRuta: 4 });

    expect(pedidoDisponibleParaRuta(pedido)).toBe(false);
    expect(obtenerDisponibilidadPedido(pedido)).toBe('En otra ruta');
  });

  it('reports orders already on the way or delivered', () => {
    expect(
      obtenerDisponibilidadPedido(buildPedido({ estado: 'en_ruta' })),
    ).toBe('En camino');
    expect(
      obtenerDisponibilidadPedido(
        buildPedido({ estado: 'entregado', idRuta: 4 }),
      ),
    ).toBe('Entregado');
  });

  it('matches availability filters', () => {
    const disponible = buildPedido();
    const asignado = buildPedido({ id: '2', idRuta: 4 });

    expect(coincideFiltroDisponibilidad(disponible, 'disponible')).toBe(true);
    expect(coincideFiltroDisponibilidad(asignado, 'disponible')).toBe(false);
    expect(coincideFiltroDisponibilidad(asignado, 'en_otra_ruta')).toBe(true);
  });
});
