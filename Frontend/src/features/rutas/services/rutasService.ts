import { ApiError, request } from '../../../lib/apiClient';
import type { Pedido } from '../../pedidos/types/pedido';
import { pedidosService } from '../../pedidos/services/pedidosService';
import type {
  AsignarRutaInput,
  RepartidorOption,
  Ruta,
  RutaAsignacion,
  RutaCreateInput,
  RutaGeometria,
  RutaUpdateInput,
  RutaValidacion,
  RutaValidacionInput,
  RegistrarEntregaInput,
  SolicitudCambioRutaInput,
} from '../types/ruta';

/** Raised when the backend rejects a duplicated route assignment. */
export class DuplicateRouteAssignmentError extends Error {
  /**
   * @param message Human-readable conflict message returned by the backend.
   */
  constructor(message: string) {
    super(message);
    this.name = 'DuplicateRouteAssignmentError';
  }
}

/**
 * Service for route generation and management operations.
 */
export const rutasService = {
  /**
   * Retrieves the list of orders available for route generation.
   *
   * @returns A promise that resolves to an array of Pedido objects.
   */
  async getPedidosDisponibles(): Promise<Pedido[]> {
    return pedidosService.getAll();
  },

  /**
   * Retrieves every route visible to the current user.
   *
   * @returns A promise that resolves to the visible routes.
   */
  async getAll(): Promise<Ruta[]> {
    return request<Ruta[]>('/ruta');
  },

  /**
   * Retrieves a single route with its stops and associated order data.
   *
   * @param id Route identifier.
   * @returns The requested route.
   */
  async getById(id: number): Promise<Ruta> {
    return request<Ruta>(`/ruta/${id}`);
  },

  /**
   * Retrieves the road-following geometry of a route in execution order.
   *
   * @param id Route identifier.
   * @returns Coordinate pairs as `[latitud, longitud]`.
   */
  async getGeometria(id: number): Promise<RutaGeometria> {
    return request<RutaGeometria>(`/ruta/${id}/geometria`);
  },

  /**
   * Retrieves the routes assigned to the authenticated driver.
   *
   * @returns A promise that resolves to the driver's routes.
   */
  async getMisRutas(): Promise<Ruta[]> {
    return request<Ruta[]>('/ruta/mis-rutas');
  },

  /**
   * Retrieves the delivery drivers available for route assignment.
   *
   * @returns The drivers registered in the system with their centers.
   */
  async getRepartidores(): Promise<RepartidorOption[]> {
    const data = await request<Array<{ idUser: number; nombre: string; centros: { id: number; nombre: string }[] }>>(
      '/repartidor',
    );
    return data.map(({ idUser, nombre, centros }) => ({ idUser, nombre, centros }));
  },

  /**
   * Assigns a pending route to a delivery driver.
   *
   * @param id Route identifier.
   * @param data Driver and planned assignment date.
   * @returns The persisted assignment.
   * @throws {DuplicateRouteAssignmentError} When the route or driver is busy.
   */
  async assign(id: number, data: AsignarRutaInput): Promise<RutaAsignacion> {
    try {
      return await request<RutaAsignacion>(`/ruta/${id}/asignar`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        throw new DuplicateRouteAssignmentError(error.message);
      }
      throw error;
    }
  },

  /**
   * Registers the supervisor approval or rejection of a pending route.
   *
   * @param id Route identifier.
   * @param data Validation date, observations and decision.
   * @returns The persisted validation.
   */
  async validate(
    id: number,
    data: RutaValidacionInput,
  ): Promise<RutaValidacion> {
    return request<RutaValidacion>(`/ruta/${id}/validar`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  /**
   * Registers a supervisor request to review the balance criteria of a route.
   *
   * @param id Route identifier.
   * @param data Criteria selected and optional suggested values.
   */
  async solicitarCambio(
    id: number,
    data: SolicitudCambioRutaInput,
  ): Promise<void> {
    await request<void>(`/ruta/${id}/solicitud-cambio`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  /**
   * Generates a route from the selected orders.
   *
   * @param pedidoIds Orders selected for the route.
   * @param fechaRealizacion ISO date planned for the route.
   * @param idLogistico Coordinator responsible for the route.
   * @param idVehiculo Vehicle used to validate route capacity.
   * @returns The generated route.
   */
  async generateRuta(
    pedidoIds: string[],
    fechaRealizacion: string,
    idLogistico: number,
    idVehiculo: number,
  ): Promise<Ruta> {
    if (pedidoIds.length === 0) {
      throw new Error('No hay pedidos seleccionados para generar la ruta');
    }

    const data: RutaCreateInput = {
      pedidosIds: pedidoIds.map(Number),
      fechaRealizacion,
      idLogistico,
      idVehiculo,
    };

    return request<Ruta>('/ruta', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  /**
   * Updates a route when the user is allowed to overwrite it.
   *
   * @param id Route identifier.
   * @param data Fields to update.
   * @returns The updated route.
   */
  async update(id: number, data: RutaUpdateInput): Promise<Ruta> {
    return request<Ruta>(`/ruta/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  /**
   * Deletes a route when the user is allowed to remove it.
   *
   * @param id Route identifier.
   */
  async remove(id: number): Promise<void> {
    await request<void>(`/ruta/${id}`, { method: 'DELETE' });
  },

  /**
   * Starts a validated route assigned to the authenticated driver.
   *
   * The vehicle is already associated with the route from its generation,
   * so no vehicle is required here.
   *
   * @param id Route identifier.
   * @returns The route in `En_Curso` state.
   */
  async iniciarRuta(id: number): Promise<Ruta> {
    return request<Ruta>(`/ruta/${id}/iniciar`, {
      method: 'PUT',
    });
  },

  /**
   * Finishes a route after every stop has a result.
   *
   * @param id Route identifier.
   * @returns The route in `Terminada` state.
   */
  async terminarRuta(id: number): Promise<Ruta> {
    return request<Ruta>(`/ruta/${id}/terminar`, { method: 'PUT' });
  },

  /**
   * Registers the result of one route stop.
   *
   * @param id Route identifier.
   * @param idParada Stop identifier.
   * @param data Delivery result, optional date and observation.
   * @returns The updated route with stops and order states.
   */
  async registrarEntrega(
    id: number,
    idParada: number,
    data: RegistrarEntregaInput,
  ): Promise<Ruta> {
    return request<Ruta>(`/ruta/${id}/paradas/${idParada}/entrega`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};
