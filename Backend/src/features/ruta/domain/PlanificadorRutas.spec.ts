import { describe, expect, it } from 'vitest';
import { haversineKm } from '../../../geo/geo.utils.js';
import {
  construirMapaCostos,
  planificarParadas,
} from './PlanificadorRutas.js';
import type { PedidoGeneracion } from './ruta.types.js';

const pedido = (
  id: number,
  idZona: number,
  latitud: number,
  longitud: number,
): PedidoGeneracion => ({
  id,
  idZona,
  idCentro: 10,
  idRuta: null,
  tipoEntrega: 'Paqueteria',
  latitud,
  longitud,
});

describe('PlanificadorRutas', () => {
  it('indexa los costos en ambos sentidos', () => {
    const mapa = construirMapaCostos([
      {
        origen: 1,
        destino: 2,
        costo: 4,
        distanciaKm: 8,
        tiempoMin: 20,
      },
    ]);

    expect(mapa.get('1-2')).toEqual({
      costo: 4,
      distanciaKm: 8,
      tiempoMin: 20,
    });
    expect(mapa.get('2-1')).toEqual(mapa.get('1-2'));
  });

  it('ordena desde el centro y numera las paradas', () => {
    const plan = planificarParadas({
      pedidos: [pedido(1, 1, 0, 2), pedido(2, 1, 0, 1)],
      centro: { latitud: 0, longitud: 0 },
      costosZonas: construirMapaCostos([]),
      criterio: 'distancia',
    });

    expect(plan.map((p) => p.pedidoId)).toEqual([2, 1]);
    expect(plan.map((p) => p.orden)).toEqual([1, 2]);
    expect(plan[0]!.distanciaDesdeAnteriorKm).toBeGreaterThan(0);
  });

  it('usa el costo del grafo entre zonas distintas', () => {
    const plan = planificarParadas({
      pedidos: [
        pedido(1, 1, 0, 1),
        pedido(2, 2, 0, 2),
        pedido(3, 3, 0, 3),
      ],
      centro: { latitud: 0, longitud: 0 },
      costosZonas: construirMapaCostos([
        {
          origen: 1,
          destino: 2,
          costo: 100,
          distanciaKm: 100,
          tiempoMin: 200,
        },
        {
          origen: 1,
          destino: 3,
          costo: 1,
          distanciaKm: 50,
          tiempoMin: 5.4,
        },
      ]),
      criterio: 'distancia',
    });

    expect(plan.map((p) => p.pedidoId)).toEqual([1, 3, 2]);
    expect(plan[1]!.distanciaDesdeAnteriorKm).toBe(50);
    expect(plan[1]!.tiempoEstimadoMin).toBe(5);
  });

  it('cae a Haversine cuando no hay camino entre zonas', () => {
    const desde = pedido(1, 1, 0, 1);
    const hasta = pedido(2, 2, 0, 2);
    const esperado =
      Math.round(haversineKm({ latitud: 0, longitud: 1 }, { latitud: 0, longitud: 2 }) * 1000) /
      1000;

    const plan = planificarParadas({
      pedidos: [desde, hasta],
      centro: { latitud: 0, longitud: 0 },
      costosZonas: construirMapaCostos([]),
      criterio: 'distancia',
    });

    expect(plan[1]!.distanciaDesdeAnteriorKm).toBe(esperado);
  });

  it('usa Haversine dentro de la misma zona aunque exista costo de grafo', () => {
    const plan = planificarParadas({
      pedidos: [pedido(1, 1, 0, 1), pedido(2, 1, 0, 2)],
      centro: { latitud: 0, longitud: 0 },
      costosZonas: construirMapaCostos([
        {
          origen: 1,
          destino: 1,
          costo: 999,
          distanciaKm: 999,
          tiempoMin: 999,
        },
      ]),
      criterio: 'distancia',
    });

    expect(plan[1]!.distanciaDesdeAnteriorKm).toBeLessThan(999);
  });

  it('respeta el criterio tiempo', () => {
    const plan = planificarParadas({
      pedidos: [pedido(1, 1, 0, 1)],
      centro: { latitud: 0, longitud: 0 },
      costosZonas: construirMapaCostos([]),
      criterio: 'tiempo',
    });

    expect(plan).toHaveLength(1);
    expect(plan[0]!.tiempoEstimadoMin).toBeGreaterThan(0);
  });
});
