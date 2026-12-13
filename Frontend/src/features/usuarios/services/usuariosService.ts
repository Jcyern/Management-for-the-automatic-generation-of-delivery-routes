import { request } from '../../../lib/apiClient';
import type {
  CentroUsuario,
  CoordinadorUsuario,
  CrearUsuarioInput,
  FlotaUsuario,
  RepartidorUsuario,
  UsuarioAdmin,
  UsuarioCreado,
  UsuarioRol,
} from '../types/usuario';

interface UsuarioApi {
  id: number;
  correo: string;
  nombre: string;
  rolEfectivo: string;
  activo: boolean;
  coordinador: CoordinadorUsuario | null;
  repartidor: RepartidorUsuario | null;
}

const ROL_DESDE_API: Record<string, UsuarioRol> = {
  ADMINISTRADOR: 'administrador',
  LOGISTICO: 'logistico',
  SUPERVISOR: 'supervisor',
  REPARTIDOR: 'repartidor',
};

const ROL_HACIA_API: Record<UsuarioRol, string> = {
  administrador: 'ADMINISTRADOR',
  logistico: 'LOGISTICO',
  supervisor: 'SUPERVISOR',
  repartidor: 'REPARTIDOR',
};

function mapCentros(centros: CentroUsuario[]): CentroUsuario[] {
  return centros.map((centro) => ({
    id: centro.id,
    nombre: centro.nombre,
  }));
}

function mapFlota(flota: FlotaUsuario): FlotaUsuario {
  return { id: flota.id, nombre: flota.nombre };
}

function mapUsuario(usuario: UsuarioApi): UsuarioAdmin {
  return {
    id: usuario.id,
    correo: usuario.correo,
    nombre: usuario.nombre,
    rol: ROL_DESDE_API[usuario.rolEfectivo] ?? 'logistico',
    activo: usuario.activo,
    coordinador: usuario.coordinador
      ? {
          especialidad: usuario.coordinador.especialidad,
          centrosCrearRuta: mapCentros(
            usuario.coordinador.centrosCrearRuta,
          ),
          centrosValidarRuta: mapCentros(
            usuario.coordinador.centrosValidarRuta,
          ),
        }
      : null,
    repartidor: usuario.repartidor
      ? {
          edad: usuario.repartidor.edad,
          flota: mapFlota(usuario.repartidor.flota),
          centros: mapCentros(usuario.repartidor.centros),
        }
      : null,
  };
}

function toApiPayload(input: CrearUsuarioInput) {
  const base = {
    email: input.email,
    password: input.password,
    nombre: input.nombre,
    rol: ROL_HACIA_API[input.rol],
  };

  if (input.rol === 'repartidor') {
    return {
      ...base,
      edad: input.edad,
      idFlota: input.idFlota,
      centrosIds: input.centrosIds,
    };
  }

  return {
    ...base,
    centrosCrearIds: input.centrosCrearIds,
    centrosValidarIds: input.centrosValidarIds,
  };
}

/**
 * Service for the administrative user management endpoints.
 *
 * Listing uses `GET /usuario`; creation reuses the admin-only
 * `POST /auth/register` endpoint.
 */
export const usuariosService = {
  /**
   * Retrieves every registered user with its effective role and profile.
   *
   * @returns A promise that resolves to the administrative user list.
   */
  getAll: async () => {
    const usuarios = await request<UsuarioApi[]>('/usuario');
    return usuarios.map(mapUsuario);
  },

  /**
   * Creates a user with the role and profile data supplied by the admin.
   *
   * @param data Validated user creation payload.
   * @returns A promise that resolves to the created user summary.
   */
  create: (data: CrearUsuarioInput) =>
    request<UsuarioCreado>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(toApiPayload(data)),
    }),

  /**
   * Removes a user from the active platform.
   *
   * The backend performs a logical deletion: the user can no longer log in
   * or appear in lists, but their historical records are preserved.
   *
   * @param id User identifier.
   */
  remove: (id: number) =>
    request<void>(`/usuario/${id}`, {
      method: 'DELETE',
    }),
};
