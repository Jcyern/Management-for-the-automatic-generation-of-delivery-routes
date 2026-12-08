import { describe, expect, it, vi } from 'vitest';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import type {
  UsuarioAdminDatos,
  UsuarioRepositoryPort,
} from '../ports/UsuarioRepositoryPort.js';
import { ListarUsuariosUseCase } from './ListarUsuariosUseCase.js';

const centros = [{ id: 1, nombre: 'Centro Norte' }];

function crearUsuario(
  overrides: Partial<UsuarioAdminDatos> = {},
): UsuarioAdminDatos {
  return {
    id: 1,
    correo: 'usuario@rutas.local',
    nombre: 'Usuario',
    rol: 'COORDINADOR',
    coordinador: {
      especialidad: 'ADMINISTRADOR',
      centrosCrearRuta: centros,
      centrosValidarRuta: centros,
    },
    repartidor: null,
    ...overrides,
  };
}

function crearRepositorio(usuarios: UsuarioAdminDatos[]) {
  return {
    listar: vi.fn().mockResolvedValue(usuarios),
  } as unknown as UsuarioRepositoryPort;
}

describe('ListarUsuariosUseCase', () => {
  it('resuelve el rol efectivo de cada usuario', async () => {
    const repositorio = crearRepositorio([
      crearUsuario({ id: 1 }),
      crearUsuario({
        id: 2,
        correo: 'supervisor@rutas.local',
        coordinador: {
          especialidad: 'SUPERVISOR',
          centrosCrearRuta: [],
          centrosValidarRuta: centros,
        },
      }),
      crearUsuario({
        id: 3,
        correo: 'logistico@rutas.local',
        coordinador: {
          especialidad: 'LOGISTICO',
          centrosCrearRuta: centros,
          centrosValidarRuta: [],
        },
      }),
      crearUsuario({
        id: 4,
        correo: 'repartidor@rutas.local',
        rol: 'REPARTIDOR',
        coordinador: null,
        repartidor: {
          edad: 30,
          flota: { id: 2, nombre: 'Flota Norte' },
          centros,
        },
      }),
    ]);

    const salida = await new ListarUsuariosUseCase(repositorio).execute();

    expect(salida.map((usuario) => usuario.rolEfectivo)).toEqual([
      RolEfectivo.ADMINISTRADOR,
      RolEfectivo.SUPERVISOR,
      RolEfectivo.LOGISTICO,
      RolEfectivo.REPARTIDOR,
    ]);
    expect(salida.every((usuario) => usuario.activo)).toBe(true);
  });

  it('conserva los datos de perfil de coordinadores y repartidores', async () => {
    const coordinador = crearUsuario();
    const repartidor = crearUsuario({
      id: 4,
      rol: 'REPARTIDOR',
      coordinador: null,
      repartidor: {
        edad: 30,
        flota: { id: 2, nombre: 'Flota Norte' },
        centros,
      },
    });

    const salida = await new ListarUsuariosUseCase(
      crearRepositorio([coordinador, repartidor]),
    ).execute();

    expect(salida[0]?.coordinador).toEqual(coordinador.coordinador);
    expect(salida[0]?.repartidor).toBeNull();
    expect(salida[1]?.repartidor).toEqual(repartidor.repartidor);
    expect(salida[1]?.coordinador).toBeNull();
  });
});
