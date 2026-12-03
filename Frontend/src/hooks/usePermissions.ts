import { useAuth } from '../features/auth/context/AuthContext';

/**
 * Permission flags derived from the current user's role.
 */
export interface Permissions {
  /** Coordinador: create and edit orders. */
  canCreatePedido: boolean;

  /** Coordinador: generate routes automatically. */
  canGenerateRuta: boolean;

  /** Supervisor: validate or reject routes. */
  canValidateRuta: boolean;

  /** Coordinador: assign routes to delivery drivers. */
  canAssignRuta: boolean;

  /** Repartidor: request a reschedule for a delivery. */
  canRequestReprogramacion: boolean;

  /** Coordinador: resolve a requested reschedule. */
  canResolveReprogramacion: boolean;

  /** Admin: manage users and distribution centers. */
  canManageUsers: boolean;
  canManageCentros: boolean;

  /** Admin: create, edit and delete zones. */
  canManageZonas: boolean;

  /** Admin: create, edit and delete fleets. */
  canManageFlotas: boolean;

  /** Admin: create, edit and delete vehicles. */
  canManageVehiculos: boolean;

  /** Admin: resolve duplicate orders and double assignments. */
  canResolveConflicts: boolean;
}

/**
 * Returns the permissions available to the current user based on their role.
 *
 * Must be used inside a component wrapped by `<AuthProvider>`.
 *
 * @returns An object with boolean flags for each action in the system.
 */
export function usePermissions(): Permissions {
  const { user } = useAuth();
  const role = user?.role;

  return {
    canCreatePedido: role === 'logistico',
    canGenerateRuta: role === 'logistico',
    canValidateRuta: role === 'supervisor',
    canAssignRuta: role === 'logistico' || role === 'admin',
    canRequestReprogramacion: role === 'repartidor',
    canResolveReprogramacion: role === 'logistico',
    canManageUsers: role === 'admin',
    canManageCentros: role === 'admin',
    canManageZonas: role === 'admin',
    canManageFlotas: role === 'admin',
    canManageVehiculos: role === 'admin',
    canResolveConflicts: role === 'admin',
  };
}