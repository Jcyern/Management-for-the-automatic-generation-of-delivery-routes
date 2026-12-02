import { request } from '../../../lib/apiClient';
import type { RepartidorOutput, RepartidorResumen } from '../types/flota';

/**
 * Service for the delivery driver (Repartidor) endpoints used by the
 * fleet management screen.
 *
 * Assignment is done by updating the driver's `idFlota`; the backend
 * validates that the target fleet exists.
 */
export const repartidoresService = {
  /**
   * Retrieves every delivery driver with its current fleet.
   *
   * @returns A promise that resolves to the list of drivers.
   */
  getAll: () => request<RepartidorResumen[]>('/repartidor'),

  /**
   * Moves a driver to the given fleet.
   *
   * @param idUser Driver identifier.
   * @param idFlota Target fleet identifier.
   * @returns A promise that resolves to the updated driver.
   */
  reasignarFlota: (idUser: number, idFlota: number) =>
    request<RepartidorOutput>(`/repartidor/${idUser}`, {
      method: 'PUT',
      body: JSON.stringify({ idFlota }),
    }),
};
