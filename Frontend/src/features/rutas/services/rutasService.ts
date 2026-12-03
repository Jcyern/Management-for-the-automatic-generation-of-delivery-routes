import { request } from '../../../lib/apiClient';
import type { Pedido } from '../../pedidos/types/pedido';
import { pedidosService } from '../../pedidos/services/pedidosService';
import type {
  Ruta,
  RutaCreateInput,
  RutaUpdateInput,
} from '../types/ruta';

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
   * Retrieves the routes assigned to the authenticated driver.
   *
   * @returns A promise that resolves to the driver's routes.
   */
  async getMisRutas(): Promise<Ruta[]> {
    return request<Ruta[]>('/ruta/mis-rutas');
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
};
