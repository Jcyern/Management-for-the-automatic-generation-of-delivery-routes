import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { haversineKm } from '../../../../../geo/geo.utils.js';
import type {
  OpcionesRuteo,
  PlanRutaOptimo,
  PuntoRuta,
  RuteoPort,
  TramoRuta,
} from '../../../application/ports/RuteoPort.js';

const BASE_URL_POR_DEFECTO = 'https://router.project-osrm.org';
const PERFIL_POR_DEFECTO = 'driving';
const TIMEOUT_MS_POR_DEFECTO = 5000;

/**
 * Máximo de destinos fijos que se prueban cuando OSRM no soporta `/trip`
 * abierto con `destination=any`. Para rutas más grandes se elige el pedido
 * más lejano al centro como destino final.
 */
const MAX_DESTINOS_FIJOS = 20;

interface RespuestaOsrm {
  code?: unknown;
  message?: unknown;
  trips?: unknown;
  routes?: unknown;
  waypoints?: unknown;
}

interface WaypointOsrm {
  waypoint_index?: unknown;
}

interface LegOsrm {
  distance?: unknown;
  duration?: unknown;
}

interface TripOsrm {
  distance?: unknown;
  duration?: unknown;
  legs?: unknown;
  geometry?: unknown;
}

interface RouteOsrm {
  geometry?: unknown;
}

/**
 * Adaptador de ruteo basado en OSRM.
 *
 * Usa `/trip` para resolver el orden óptimo de visita (TSP) y `/route` para
 * dibujar un recorrido con un orden ya fijado. El servicio puede ser el demo
 * público o una instancia propia, configurable con `OSRM_BASE_URL`.
 */
@Injectable()
export class OsrmRuteoAdapter implements RuteoPort {
  private readonly logger = new Logger(OsrmRuteoAdapter.name);
  private readonly baseUrl: string;
  private readonly perfil: string;
  private readonly timeoutMs: number;
  private readonly habilitado: boolean;
  /** Evita repetir la petición abierta cuando la instancia no la soporta. */
  private destinoAbiertoNoSoportado = false;

  constructor(config: ConfigService) {
    this.baseUrl = (
      config.get<string>('OSRM_BASE_URL') ?? BASE_URL_POR_DEFECTO
    ).replace(/\/+$/, '');
    this.perfil = config.get<string>('OSRM_PROFILE') ?? PERFIL_POR_DEFECTO;
    const timeout = leerEntero(config.get<string>('OSRM_TIMEOUT_MS'));
    this.timeoutMs =
      timeout !== null && timeout > 0 ? timeout : TIMEOUT_MS_POR_DEFECTO;
    this.habilitado =
      (config.get<string>('OSRM_ENABLED') ?? 'true').toLowerCase() !== 'false';
  }

  async optimizarRuta(
    puntos: readonly PuntoRuta[],
    opciones?: OpcionesRuteo,
  ): Promise<PlanRutaOptimo> {
    if (!this.habilitado) {
      throw new Error('El ruteo OSRM está deshabilitado (OSRM_ENABLED=false).');
    }
    if (puntos.length === 0) {
      throw new Error('OSRM requiere al menos el centro de distribución.');
    }
    if (puntos.length === 1) {
      return {
        orden: [],
        tramos: [],
        geometria: [[puntos[0]!.latitud, puntos[0]!.longitud]],
        distanciaTotalKm: 0,
        tiempoTotalMin: 0,
      };
    }

    const perfil = opciones?.perfil ?? this.perfil;

    if (!this.destinoAbiertoNoSoportado) {
      try {
        const respuesta = await this.pedir('trip', puntos, perfil, {
          roundtrip: 'false',
          source: 'first',
          geometries: 'geojson',
          overview: 'full',
          steps: 'false',
        });
        return this.leerPlanTrip(respuesta, puntos);
      } catch (error) {
        if (!esSolicitudNoSoportada(error)) {
          throw error;
        }
        this.destinoAbiertoNoSoportado = true;
        this.logger.debug(
          'OSRM no soporta /trip con destino abierto; se prueban destinos fijos.',
        );
      }
    }

    return this.optimizarConDestinoFijo(puntos, perfil);
  }

  /**
   * Resuelve el TSP abierto probando cada pedido como destino final.
   *
   * OSRM con CH solo acepta `source=first&destination=last`; al fijar cada
   * pedido como último punto se cubren todos los finales posibles y se elige
   * el recorrido de menor duración.
   */
  private async optimizarConDestinoFijo(
    puntos: readonly PuntoRuta[],
    perfil: string,
  ): Promise<PlanRutaOptimo> {
    const candidatos = this.candidatosDestino(puntos);
    let mejor:
      | {
          plan: PlanRutaOptimo;
          puntosReordenados: PuntoRuta[];
          mapaIndices: number[];
        }
      | null = null;

    for (const fin of candidatos) {
      try {
        const mapaIndices = [
          0,
          ...Array.from(
            { length: puntos.length - 1 },
            (_, i) => i + 1,
          ).filter((indice) => indice !== fin),
          fin,
        ];
        const puntosReordenados = mapaIndices.map((indice) => puntos[indice]!);
        const respuesta = await this.pedir('trip', puntosReordenados, perfil, {
          roundtrip: 'false',
          source: 'first',
          destination: 'last',
          overview: 'false',
          steps: 'false',
        });
        const plan = this.leerPlanTrip(
          respuesta,
          puntosReordenados,
          mapaIndices,
        );
        if (!mejor || esMejorPlan(plan, mejor.plan)) {
          mejor = { plan, puntosReordenados, mapaIndices };
        }
      } catch (error) {
        this.logger.warn(
          `OSRM falló al probar el destino ${fin}: ${mensajeError(error)}`,
        );
      }
    }

    if (!mejor) {
      throw new Error('OSRM no pudo calcular la ruta con destinos fijos.');
    }

    // Repetimos la mejor variante con geometría completa. Si solo falla este
    // paso, conservamos el orden y los tramos ya calculados.
    try {
      const respuestaFinal = await this.pedir(
        'trip',
        mejor.puntosReordenados,
        perfil,
        {
          roundtrip: 'false',
          source: 'first',
          destination: 'last',
          geometries: 'geojson',
          overview: 'full',
          steps: 'false',
        },
      );
      return this.leerPlanTrip(
        respuestaFinal,
        mejor.puntosReordenados,
        mejor.mapaIndices,
      );
    } catch (error) {
      this.logger.warn(
        `OSRM no devolvió la geometría de la mejor ruta: ${mensajeError(error)}`,
      );
      return mejor.plan;
    }
  }

  /**
   * Devuelve los pedidos que se probarán como destino final. En rutas grandes
   * se usa solo el más lejano al centro para acotar el número de peticiones.
   */
  private candidatosDestino(puntos: readonly PuntoRuta[]): number[] {
    const pedidos = Array.from(
      { length: puntos.length - 1 },
      (_, i) => i + 1,
    );
    if (pedidos.length <= MAX_DESTINOS_FIJOS) return pedidos;

    const centro = puntos[0]!;
    let elegido = pedidos[0]!;
    let mayorDistancia = -1;
    for (const indice of pedidos) {
      const distancia = haversineKm(centro, puntos[indice]!);
      if (distancia > mayorDistancia) {
        mayorDistancia = distancia;
        elegido = indice;
      }
    }
    return [elegido];
  }

  /** Traduce una respuesta `/trip` a un plan de visita. */
  private leerPlanTrip(
    respuesta: RespuestaOsrm,
    puntos: readonly PuntoRuta[],
    mapaIndices?: readonly number[],
  ): PlanRutaOptimo {
    const trip = leerPrimero(respuesta.trips) as TripOsrm | null;
    if (!trip) {
      throw new Error('OSRM no devolvió una ruta para los puntos indicados.');
    }

    const waypoints = leerArray<WaypointOsrm>(respuesta.waypoints);
    if (!waypoints || waypoints.length !== puntos.length) {
      throw new Error('OSRM devolvió una cantidad de waypoints inesperada.');
    }

    const orden = leerOrdenOptimo(waypoints, mapaIndices);
    const legs = leerArray<LegOsrm>(trip.legs);
    if (!legs || legs.length < orden.length) {
      throw new Error('OSRM no devolvió los tramos completos de la ruta.');
    }

    const tramos: TramoRuta[] = orden.map((_, posicion) => {
      const leg = legs[posicion]!;
      return {
        distanciaKm: redondearKm((leerNumero(leg.distance) ?? 0) / 1000),
        tiempoMin: minutos(leerNumero(leg.duration) ?? 0),
      };
    });

    return {
      orden,
      tramos,
      geometria: leerGeometria(trip.geometry) ?? [],
      distanciaTotalKm: redondearKm((leerNumero(trip.distance) ?? 0) / 1000),
      tiempoTotalMin: minutos(leerNumero(trip.duration) ?? 0),
    };
  }

  async geometriaRuta(
    puntos: readonly PuntoRuta[],
    opciones?: OpcionesRuteo,
  ): Promise<[number, number][]> {
    if (!this.habilitado) {
      throw new Error('El ruteo OSRM está deshabilitado (OSRM_ENABLED=false).');
    }
    if (puntos.length === 0) {
      throw new Error('OSRM requiere al menos un punto para dibujar la ruta.');
    }
    if (puntos.length === 1) {
      return [[puntos[0]!.latitud, puntos[0]!.longitud]];
    }

    const respuesta = await this.pedir(
      'route',
      puntos,
      opciones?.perfil ?? this.perfil,
      {
        overview: 'full',
        geometries: 'geojson',
        steps: 'false',
      },
    );

    const route = leerPrimero(respuesta.routes) as RouteOsrm | null;
    const geometria = route ? leerGeometria(route.geometry) : null;
    if (!geometria) {
      throw new Error('OSRM no devolvió la geometría de la ruta.');
    }
    return geometria;
  }

  /** Realiza la petición a OSRM y valida la envoltura común de la respuesta. */
  private async pedir(
    servicio: 'trip' | 'route',
    puntos: readonly PuntoRuta[],
    perfil: string,
    parametros: Record<string, string>,
  ): Promise<RespuestaOsrm> {
    const coordenadas = puntos
      .map((punto) => `${punto.longitud},${punto.latitud}`)
      .join(';');
    const url = new URL(
      `${this.baseUrl}/${servicio}/v1/${encodeURIComponent(perfil)}/${coordenadas}`,
    );
    for (const [clave, valor] of Object.entries(parametros)) {
      url.searchParams.set(clave, valor);
    }

    const inicio = Date.now();
    const respuesta = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const datos: unknown = await respuesta.json().catch(() => null);
    const codigo =
      esObjeto(datos) && typeof datos.code === 'string'
        ? datos.code
        : undefined;

    if (!respuesta.ok) {
      const mensaje =
        esObjeto(datos) && typeof datos.message === 'string'
          ? datos.message
          : `${respuesta.status} ${respuesta.statusText}`;
      throw new OsrmError(`OSRM no pudo calcular la ruta: ${mensaje}`, codigo);
    }

    if (!esObjeto(datos) || datos.code !== 'Ok') {
      const mensaje =
        esObjeto(datos) && typeof datos.message === 'string'
          ? datos.message
          : 'respuesta inválida';
      throw new OsrmError(`OSRM no pudo calcular la ruta: ${mensaje}`, codigo);
    }

    this.logger.debug(
      `OSRM /${servicio} (${puntos.length} puntos) en ${Date.now() - inicio} ms`,
    );
    return datos as RespuestaOsrm;
  }
}

/**
 * Convierte los waypoints de OSRM en índices de pedidos ordenados.
 *
 * `waypoints` llega en el orden de entrada y cada elemento expone
 * `waypoint_index`, la posición que ocupa en el recorrido. El índice 0 de
 * entrada es el centro, por lo que el resultado referencia los pedidos.
 */
function leerOrdenOptimo(
  waypoints: readonly WaypointOsrm[],
  mapaIndices?: readonly number[],
): number[] {
  const posiciones = waypoints.map((waypoint, indice) => ({
    indiceOriginal: mapaIndices?.[indice] ?? indice,
    posicion: leerEntero(waypoint.waypoint_index),
  }));

  if (posiciones.some(({ posicion }) => posicion === null)) {
    throw new Error('OSRM devolvió waypoints sin una posición válida.');
  }

  const ordenados = posiciones
    .filter(({ indiceOriginal }) => indiceOriginal > 0)
    .sort((a, b) => (a.posicion as number) - (b.posicion as number));

  const posicionesEsperadas = new Set(
    posiciones.map(({ posicion }) => posicion as number),
  );
  const posicionesOrdenadas = [...posicionesEsperadas].sort((a, b) => a - b);
  if (
    posicionesEsperadas.size !== posiciones.length ||
    posicionesOrdenadas.some((posicion, indice) => posicion !== indice)
  ) {
    throw new Error('OSRM devolvió posiciones de visita inválidas.');
  }

  return ordenados.map(({ indiceOriginal }) => indiceOriginal - 1);
}

/** Error de OSRM que conserva el código devuelto (`NotImplemented`, etc.). */
class OsrmError extends Error {
  constructor(
    message: string,
    readonly codigo?: string,
  ) {
    super(message);
    this.name = 'OsrmError';
  }
}

function esSolicitudNoSoportada(error: unknown): boolean {
  return error instanceof OsrmError && error.codigo === 'NotImplemented';
}

function esMejorPlan(
  candidato: PlanRutaOptimo,
  actual: PlanRutaOptimo,
): boolean {
  if (candidato.tiempoTotalMin !== actual.tiempoTotalMin) {
    return candidato.tiempoTotalMin < actual.tiempoTotalMin;
  }
  return candidato.distanciaTotalKm < actual.distanciaTotalKm;
}

function mensajeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function leerGeometria(valor: unknown): [number, number][] | null {
  if (!esObjeto(valor)) return null;
  if (valor.type !== 'LineString' || !Array.isArray(valor.coordinates)) {
    return null;
  }

  const puntos: [number, number][] = [];
  for (const coordenada of valor.coordinates) {
    if (!Array.isArray(coordenada) || coordenada.length < 2) return null;
    const longitud = Number(coordenada[0]);
    const latitud = Number(coordenada[1]);
    if (!Number.isFinite(longitud) || !Number.isFinite(latitud)) return null;
    puntos.push([latitud, longitud]);
  }
  return puntos;
}

function leerPrimero(valor: unknown): unknown {
  if (!Array.isArray(valor) || valor.length === 0) return null;
  return valor[0];
}

function leerArray<T>(valor: unknown): T[] | null {
  return Array.isArray(valor) ? (valor as T[]) : null;
}

function leerNumero(valor: unknown): number | null {
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

function leerEntero(valor: unknown): number | null {
  const numero = leerNumero(valor);
  return numero !== null && Number.isInteger(numero) ? numero : null;
}

function redondearKm(km: number): number {
  return Math.round(km * 1000) / 1000;
}

function minutos(segundos: number): number {
  if (segundos <= 0) return 0;
  return Math.max(1, Math.round(segundos / 60));
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null;
}
