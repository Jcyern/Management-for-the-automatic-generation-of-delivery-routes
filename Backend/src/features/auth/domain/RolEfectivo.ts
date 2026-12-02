/**
 * Effective role used by authorization guards and the frontend session.
 */
export enum RolEfectivo {
  REPARTIDOR = 'REPARTIDOR',
  LOGISTICO = 'LOGISTICO',
  SUPERVISOR = 'SUPERVISOR',
  ADMINISTRADOR = 'ADMINISTRADOR',
}

/**
 * Maps a coordinator effective role to its persisted specialty.
 */
export const ESPECIALIDAD_POR_ROL: Record<
  Exclude<RolEfectivo, RolEfectivo.REPARTIDOR>,
  string
> = {
  [RolEfectivo.LOGISTICO]: 'LOGISTICO',
  [RolEfectivo.SUPERVISOR]: 'SUPERVISOR',
  [RolEfectivo.ADMINISTRADOR]: 'ADMINISTRADOR',
};

/**
 * Resolves the effective role from the persisted user and coordinator data.
 *
 * @param usuario Persisted user role and optional coordinator specialty.
 * @returns The effective role used by the application.
 */
export function calcularRolEfectivo(usuario: {
  rol: string;
  coordinador: { especialidad: string } | null;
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

/**
 * Returns the coordinator specialty associated with an effective role.
 *
 * @param rol Effective role to translate.
 * @returns The persisted specialty, or `null` for delivery drivers.
 */
export function especialidadDeRol(rol: RolEfectivo): string | null {
  if (rol === RolEfectivo.REPARTIDOR) {
    return null;
  }

  return ESPECIALIDAD_POR_ROL[rol];
}
