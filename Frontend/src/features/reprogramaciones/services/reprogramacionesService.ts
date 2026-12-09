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
   * Creates a reschedule request for an assigned order.
   *
   * @param data Coordinator and order identifiers.
   * @returns The persisted pending request.
   */
  create: (data: CrearReprogramacionInput) =>
    request<Reprogramacion>('/reprogramaciones', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /**
   * Resolves a pending request.
   *
   * @param id Request identifier.
   * @param resultado Coordinator decision.
   * @returns The updated request.
   */
  resolve: (id: number, resultado: boolean) =>
    request<Reprogramacion>(`/reprogramaciones/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ resultado }),
    }),
};
