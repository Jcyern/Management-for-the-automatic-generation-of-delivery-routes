import { request } from '../../../lib/apiClient';
import type {
  Vehiculo,
  VehiculoInput,
  VehiculoResumen,
} from '../types/vehiculo';

/**
 * Service for the vehicle (Vehiculo) endpoints.
 *
 * Only knows the API contract: paths, HTTP methods and payloads.
 * Token and Content-Type are handled by `apiClient`.
 */
export const vehiculosService = {
  /**
   * Retrieves all vehicles with their fleet reference.
   *
   * @returns A promise that resolves to the list of vehicles.
   */
  getAll: () => request<Vehiculo[]>('/vehiculo'),

  /**
   * Retrieves a single vehicle by its id.
   *
   * @param id Vehicle identifier.
   * @returns A promise that resolves to the vehicle.
   */
  getById: (id: number) => request<Vehiculo>(`/vehiculo/${id}`),

  /**
   * Creates a new vehicle.
   *
   * @param data Vehicle fields to create.
   * @returns A promise that resolves to the created vehicle summary.
   */
  create: (data: VehiculoInput) =>
    request<VehiculoResumen>('/vehiculo', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /**
   * Updates an existing vehicle.
   *
   * @param id Vehicle identifier.
   * @param data Vehicle fields to update.
   * @returns A promise that resolves to the updated vehicle summary.
   */
  update: (id: number, data: VehiculoInput) =>
    request<VehiculoResumen>(`/vehiculo/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  /**
   * Deletes a vehicle. The backend rejects the operation when the vehicle
   * still has completed routes associated.
   *
   * @param id Vehicle identifier.
   * @returns A promise that resolves to the deleted vehicle summary.
   */
  remove: (id: number) =>
    request<VehiculoResumen>(`/vehiculo/${id}`, { method: 'DELETE' }),
};
