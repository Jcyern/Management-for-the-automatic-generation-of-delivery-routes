import { NotFoundException } from '@nestjs/common';
import type { RutaDetalleReadModel } from '../../domain/ruta.types.js';
import type { PuntoRuta, RuteoPort } from '../ports/RuteoPort.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';

const TTL_CACHE_MS = 10 * 60 * 1000;
const MAX_ENTRADAS_CACHE = 100;

interface EntradaCache {
  expira: number;
  geometria: [number, number][];
}

/**
 * Calcula (y cachea en memoria) la geometría por calles de una ruta guardada.
 *
 * Usa el orden de paradas ya persistido, por lo que el dibujo coincide con la
 * secuencia de ejecución de la ruta. La geometría se pide al motor de ruteo y
 * no se persiste: se recalcula cuando expira la caché.
 */
export class ObtenerGeometriaRutaUseCase {
  private readonly cache = new Map<string, EntradaCache>();

  constructor(
    private readonly repo: RutaRepositoryPort,
    private readonly ruteo: RuteoPort,
  ) {}

  async execute(id: number): Promise<{ geometria: [number, number][] }> {
    const ruta = await this.repo.buscarPorId(id);
    if (!ruta) throw new NotFoundException(`Ruta ${id} no encontrada`);

    const puntos = extraerPuntosRuta(ruta);
    if (puntos.length === 0) return { geometria: [] };

    const clave = claveCache(id, puntos);
    const ahora = Date.now();
    const cacheado = this.cache.get(clave);
    if (cacheado && cacheado.expira > ahora) {
      return { geometria: cacheado.geometria };
    }

    const geometria = await this.ruteo.geometriaRuta(puntos);
    this.guardar(clave, geometria, ahora);
    return { geometria };
  }

  private guardar(
    clave: string,
    geometria: [number, number][],
    ahora: number,
  ): void {
    if (this.cache.size >= MAX_ENTRADAS_CACHE) {
      const primera = this.cache.keys().next().value;
      if (primera !== undefined) this.cache.delete(primera);
    }
    this.cache.set(clave, { expira: ahora + TTL_CACHE_MS, geometria });
  }
}

/**
 * Extrae los puntos a dibujar de una ruta: el centro como origen y una
 * posición por parada (centroide si la parada tiene varios pedidos).
 *
 * Las paradas se ordenan por `orden` y se omiten las que no tienen coordenadas.
 */
export function extraerPuntosRuta(ruta: RutaDetalleReadModel): PuntoRuta[] {
  const paradas = leerArray(ruta.paradas)
    .map(leerParada)
    .filter((parada) => parada !== null)
    .sort((a, b) => a.orden - b.orden);

  const idCentro =
    paradas[0]?.pedidos.find((pedido) => pedido.idCentro !== null)?.idCentro ??
    paradas[0]?.pedidos[0]?.idCentro ??
    null;

  const centros = leerArray(ruta.zonasCubiertas)
    .flatMap((zona) => (esObjeto(zona) ? leerArray(zona.centros) : []))
    .map(leerCentro)
    .filter((centro) => centro !== null);

  const centro =
    (idCentro !== null
      ? centros.find((candidato) => candidato.id === idCentro)
      : undefined) ?? centros[0];

  const puntos: PuntoRuta[] = [];
  if (centro && centro.latitud !== null && centro.longitud !== null) {
    puntos.push({ latitud: centro.latitud, longitud: centro.longitud });
  }

  for (const parada of paradas) {
    const conCoords = parada.pedidos.filter(
      (pedido) => pedido.latitud !== null && pedido.longitud !== null,
    );
    if (conCoords.length === 0) continue;

    puntos.push({
      latitud:
        conCoords.reduce((total, pedido) => total + (pedido.latitud as number), 0) /
        conCoords.length,
      longitud:
        conCoords.reduce(
          (total, pedido) => total + (pedido.longitud as number),
          0,
        ) / conCoords.length,
    });
  }

  return puntos;
}

interface PedidoCrudo {
  idCentro: number | null;
  latitud: number | null;
  longitud: number | null;
}

interface ParadaCruda {
  orden: number;
  pedidos: PedidoCrudo[];
}

interface CentroCrudo {
  id: number | null;
  latitud: number | null;
  longitud: number | null;
}

function leerParada(valor: unknown): ParadaCruda | null {
  if (!esObjeto(valor)) return null;
  return {
    orden: leerNumero(valor.orden) ?? 0,
    pedidos: leerArray(valor.pedidoAsociados)
      .map(leerPedido)
      .filter((pedido) => pedido !== null),
  };
}

function leerPedido(valor: unknown): PedidoCrudo | null {
  if (!esObjeto(valor)) return null;
  return {
    idCentro: leerNumero(valor.idCentro),
    latitud: leerNumero(valor.latitud),
    longitud: leerNumero(valor.longitud),
  };
}

function leerCentro(valor: unknown): CentroCrudo | null {
  if (!esObjeto(valor)) return null;
  return {
    id: leerNumero(valor.id),
    latitud: leerNumero(valor.latitud),
    longitud: leerNumero(valor.longitud),
  };
}

function claveCache(id: number, puntos: readonly PuntoRuta[]): string {
  const coordenadas = puntos
    .map((punto) => `${punto.latitud.toFixed(6)},${punto.longitud.toFixed(6)}`)
    .join('|');
  return `ruta:${id}:geometria:${coordenadas}`;
}

function leerArray(valor: unknown): unknown[] {
  return Array.isArray(valor) ? valor : [];
}

function leerNumero(valor: unknown): number | null {
  if (valor === null || valor === undefined) return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null;
}
