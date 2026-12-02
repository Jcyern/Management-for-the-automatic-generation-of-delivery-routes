import { ApiError, request } from '../../../lib/apiClient';
import type {
  CentroPedidoOption,
  EstadoPedido,
  Pedido,
  PedidoCreateInput,
  PedidoFilters,
  PedidoUpdateInput,
  Prioridad,
  TipoEntrega,
} from '../types/pedido';

/**
 * Raw response shape from the backend's /order endpoint.
 */
interface BackendPedido {
  id: number;
  prioridad: Prioridad;
  tipoEntrega: TipoEntrega;
  fechaPrevista: string;
  fechaEntrega: string | null;
  estado: EstadoPedido;
  destinatario: string;
  direccion: string;
  latitud: number | null;
  longitud: number | null;
  idCentro: number;
  idCoordinador: number;
  idZona: number;
  idRuta: number | null;
  centro?: { nombre: string };
  coordinador?: { nombre: string };
}

/**
 * Maps an order from the backend contract to the frontend model.
 *
 * @param pedido Raw order returned by the API.
 * @returns The order in the shape used by the UI.
 */
function aPedido(pedido: BackendPedido): Pedido {
  return {
    id: String(pedido.id),
    centroId: pedido.idCentro,
    centroNombre: pedido.centro?.nombre ?? `Centro #${pedido.idCentro}`,
    zonaId: pedido.idZona,
    tipoEntrega: pedido.tipoEntrega,
    prioridad: pedido.prioridad,
    estado: pedido.estado,
    idRuta: pedido.idRuta,
    direccion: pedido.direccion,
    destinatario: pedido.destinatario,
    idCoordinador: pedido.idCoordinador,
    creadoPor: pedido.coordinador?.nombre ?? 'Desconocido',
    fechaPrevista: pedido.fechaPrevista,
    fechaEntrega: pedido.fechaEntrega,
    latitud: pedido.latitud,
    longitud: pedido.longitud,
  };
}

/**
 * Builds the query string for the supported backend filters.
 *
 * @param filters Filters selected in the UI.
 * @returns A query string beginning with `?`, or an empty string.
 */
function buildQuery(filters: PedidoFilters): string {
  const params = new URLSearchParams();

  if (filters.estado) params.set('estado', filters.estado);
  if (filters.tipoEntrega) params.set('tipoEntrega', filters.tipoEntrega);
  if (filters.prioridad) params.set('prioridad', filters.prioridad);
  if (filters.zonaId !== undefined) {
    params.set('idZona', String(filters.zonaId));
  }

  const query = params.toString();
  return query ? `?${query}` : '';
}

/**
 * Raised when the backend rejects an order because it already exists.
 */
export class DuplicatePedidoError extends Error {
  /**
   * @param message Human-readable duplicate message.
   */
  constructor(message: string) {
    super(message);
    this.name = 'DuplicatePedidoError';
  }
}

/**
 * Converts a 409 response into a duplicate-order error.
 *
 * @param error Error thrown by the API client.
 */
function throwIfDuplicate(error: unknown): void {
  if (error instanceof ApiError && error.status === 409) {
    throw new DuplicatePedidoError(error.message);
  }
}

/**
 * Service for the order (Pedido) endpoints.
 *
 * Only knows paths, HTTP methods and payloads. The base URL, JWT and
 * error handling are resolved by `apiClient`.
 */
export const pedidosService = {
  /**
   * Retrieves orders from the backend, applying the server-side filters.
   *
   * @param filters Optional filters for estado, tipoEntrega, prioridad and zona.
   * @returns The matching orders.
   */
  async getAll(filters: PedidoFilters = {}): Promise<Pedido[]> {
    const data = await request<BackendPedido[]>(
      `/order${buildQuery(filters)}`,
    );

    return data.map(aPedido);
  },

  /**
   * Retrieves the centers and zones where the current user can create orders.
   *
   * @returns The authorized centers with their zones.
   */
  async getCentros(): Promise<CentroPedidoOption[]> {
    return request<CentroPedidoOption[]>('/order/centros');
  },

  /**
   * Retrieves every center and zone the current user can read.
   *
   * Unlike `getCentros`, this includes centers a supervisor can validate or a
   * driver is assigned to, which is what the order filters need.
   *
   * @returns The visible centers with their zones.
   */
  async getCentrosVisibles(): Promise<CentroPedidoOption[]> {
    const centros = await request<
      Array<{
        id: number;
        nombre: string;
        zonas: { id: number; nombre: string }[];
      }>
    >('/centro');

    return centros.map((centro) => ({
      id: centro.id,
      nombre: centro.nombre,
      zonas: centro.zonas,
    }));
  },

  /**
   * Creates a new order in the backend.
   *
   * The coordinator and any delivery timestamp are derived by the backend.
   * An optional expected date is converted to ISO before being sent.
   *
   * @param data Order fields to create.
   * @returns The created order.
   */
  async create(data: PedidoCreateInput): Promise<Pedido> {
    try {
      const created = await request<BackendPedido>('/order', {
        method: 'POST',
        body: JSON.stringify({
          destinatario: data.destinatario,
          direccion: data.direccion,
          idCentro: data.centroId,
          idZona: data.zonaId,
          tipoEntrega: data.tipoEntrega,
          prioridad: data.prioridad,
          ...(data.fechaPrevista
            ? { fechaPrevista: new Date(data.fechaPrevista).toISOString() }
            : {}),
        }),
      });

      return aPedido(created);
    } catch (error) {
      throwIfDuplicate(error);
      throw error;
    }
  },

  /**
   * Updates an existing order.
   *
   * Only the coordinator that created the order or an administrator may
   * modify it. The backend enforces that rule and returns a 403 otherwise.
   *
   * @param id Order identifier.
   * @param data Fields to update.
   * @returns The updated order.
   */
  async update(id: string, data: PedidoUpdateInput): Promise<Pedido> {
    try {
      const updated = await request<BackendPedido>(`/order/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...(data.destinatario !== undefined
            ? { destinatario: data.destinatario }
            : {}),
          ...(data.direccion !== undefined
            ? { direccion: data.direccion }
            : {}),
          ...(data.centroId !== undefined ? { idCentro: data.centroId } : {}),
          ...(data.zonaId !== undefined ? { idZona: data.zonaId } : {}),
          ...(data.tipoEntrega !== undefined
            ? { tipoEntrega: data.tipoEntrega }
            : {}),
          ...(data.prioridad !== undefined
            ? { prioridad: data.prioridad }
            : {}),
          ...(data.fechaPrevista
            ? { fechaPrevista: new Date(data.fechaPrevista).toISOString() }
            : {}),
        }),
      });

      return aPedido(updated);
    } catch (error) {
      throwIfDuplicate(error);
      throw error;
    }
  },

  /**
   * Deletes an order.
   *
   * The backend rejects deletion when the requester is not the creator or when
   * a non-admin tries to remove an order already assigned to a route.
   *
   * @param id Order identifier.
   */
  async delete(id: string): Promise<void> {
    await request<void>(`/order/${id}`, { method: 'DELETE' });
  },
};
