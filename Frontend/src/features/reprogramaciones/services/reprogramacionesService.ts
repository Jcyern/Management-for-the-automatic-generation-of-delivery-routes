import { request } from '../../../lib/apiClient';
import type {
  CrearReprogramacionInput,
  Reprogramacion,
} from '../types/reprogramacion';

/**
 * Service for the delivery reschedule request endpoints.
 */
export const reprogramacionesService = {
  /**
   * Retrieves the requests visible to the authenticated role.
   *
   * @returns The visible reschedule requests.
   */
  getAll: () => request<Reprogramacion[]>('/reprogramaciones'),

  /**
   * Creates a reschedule request for every order of a route stop.
   *
   * @param data Stop requested by the driver.
   * @returns The persisted pending requests.
   */
  create: (data: CrearReprogramacionInput) =>
    request<Reprogramacion[]>('/reprogramaciones/parada', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /**
   * Resolves a pending request on behalf of the coordinator.
   *
   * @param id Request identifier.
   * @param resultado Coordinator decision.
   * @param fechaReprogramada New estimated date, required on approval.
   * @returns The updated request.
   */
  resolve: (id: number, resultado: boolean, fechaReprogramada?: string) =>
    request<Reprogramacion>(`/reprogramaciones/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        resultado,
        ...(fechaReprogramada ? { fechaReprogramada } : {}),
      }),
    }),
};
