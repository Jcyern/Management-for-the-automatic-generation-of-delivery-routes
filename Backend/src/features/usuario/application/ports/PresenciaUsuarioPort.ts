export const PRESENCIA_USUARIO_PORT = Symbol('PRESENCIA_USUARIO_PORT');

/**
 * Resolves which users are currently active in the application.
 *
 * It is intentionally separate from the user repository: presence lives in
 * Redis, while user data lives in PostgreSQL.
 */
export interface PresenciaUsuarioPort {
  /**
   * @param ids User identifiers to check.
   * @returns The subset of identifiers that are currently online.
   */
  estanEnLinea(ids: number[]): Promise<Set<number>>;

  /**
   * Invalidates every session of a user after a logical deletion.
   *
   * @param id User identifier.
   */
  revocar(id: number): Promise<void>;
}
