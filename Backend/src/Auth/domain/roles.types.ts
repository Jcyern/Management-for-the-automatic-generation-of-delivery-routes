export const ROLES_USUARIO = ['COORDINADOR', 'REPARTIDOR'] as const;

export type RolUsuario = (typeof ROLES_USUARIO)[number];

export const ESPECIALIDADES_COORDINADOR = [
  'LOGISTICO',
  'SUPERVISOR',
  'ADMINISTRADOR',
] as const;

export type EspecialidadCoordinador = (typeof ESPECIALIDADES_COORDINADOR)[number];
