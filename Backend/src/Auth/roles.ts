import type {
  EspecialidadCoordinador,
  RolUsuario,
} from './domain/roles.types.js';

/**
 * Rol "aplanado" que usa la aplicación para autorizar peticiones.
 * Mezcla el rol de usuario con la especialidad del coordinador logístico.
 */
export enum RolEfectivo {
  REPARTIDOR = 'REPARTIDOR',
  LOGISTICO = 'LOGISTICO',
  SUPERVISOR = 'SUPERVISOR',
  ADMINISTRADOR = 'ADMINISTRADOR',
}

/** Clave de metadata que lee RolesGuard. */
export const ROLES_KEY = 'roles';

/** Clave de metadata que lee JwtAuthGuard para rutas públicas. */
export const IS_PUBLIC_KEY = 'isPublic';

/** Traduce el rol almacenado en BD al rol efectivo. */
export function rolEfectivo(usuario: {
  rol: RolUsuario;
  coordinador: { especialidad: EspecialidadCoordinador } | null;
}): RolEfectivo {
  if (usuario.rol === 'REPARTIDOR') {
    return RolEfectivo.REPARTIDOR;
  }

  switch (usuario.coordinador?.especialidad) {
    case 'ADMINISTRADOR':
      return RolEfectivo.ADMINISTRADOR;
    case 'SUPERVISOR':
      return RolEfectivo.SUPERVISOR;
    default:
      return RolEfectivo.LOGISTICO;
  }
}

/** Traduce el rol efectivo del coordinador a la especialidad de BD. */
export const ESPECIALIDAD_POR_ROL: Record<
  Exclude<RolEfectivo, RolEfectivo.REPARTIDOR>,
  EspecialidadCoordinador
> = {
  [RolEfectivo.LOGISTICO]: 'LOGISTICO',
  [RolEfectivo.SUPERVISOR]: 'SUPERVISOR',
  [RolEfectivo.ADMINISTRADOR]: 'ADMINISTRADOR',
};
