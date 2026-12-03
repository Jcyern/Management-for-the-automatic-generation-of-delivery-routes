import { request } from '../../../lib/apiClient';
import type { Flota, FlotaInput, FlotaResumen } from '../types/flota';

/**
 * Service for the fleet (Flota) endpoints.
 *
 * Only knows the API contract: paths, HTTP methods and payloads.
 * Token and Content-Type are handled by `apiClient`.
 */
export const flotasService = {
  /**
   * Retrieves all fleets, including their vehicles and drivers.
   *
   * @returns A promise that resolves to the list of fleets.
   */
  getAll: () => request<Flota[]>('/flota'),

  /**
   * Retrieves a single fleet with its relations.
   *
   * @param id Fleet identifier.
   * @returns A promise that resolves to the fleet.
   */
  getById: (id: number) => request<Flota>(`/flota/${id}`),

  /**
   * Creates a new fleet.
   *
   * @param data Fleet fields to create.
   * @returns A promise that resolves to the created fleet summary.
   */
  create: (data: FlotaInput) =>
    request<FlotaResumen>('/flota', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /**
   * Updates an existing fleet.
   *
   * @param id Fleet identifier.
   * @param data Fleet fields to update.
   * @returns A promise that resolves to the updated fleet summary.
   */
  update: (id: number, data: FlotaInput) =>
    request<FlotaResumen>(`/flota/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  /**
   * Deletes a fleet. The backend rejects the operation when the fleet
   * still has vehicles or drivers associated.
   *
   * @param id Fleet identifier.
   * @returns A promise that resolves to the deleted fleet summary.
   */
  remove: (id: number) =>
    request<FlotaResumen>(`/flota/${id}`, { method: 'DELETE' }),
};
