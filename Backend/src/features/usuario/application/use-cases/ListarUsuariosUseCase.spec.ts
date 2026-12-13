import { describe, expect, it, vi } from 'vitest';
import { RolEfectivo } from '../../../auth/domain/RolEfectivo.js';
import type { PresenciaUsuarioPort } from '../ports/PresenciaUsuarioPort.js';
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

function crearPresencia(enLinea: number[]) {
  return {
    estanEnLinea: vi.fn().mockResolvedValue(new Set(enLinea)),
  } as unknown as PresenciaUsuarioPort;
}

function crearCaso(
  usuarios: UsuarioAdminDatos[],
  enLinea: number[] = [],
): ListarUsuariosUseCase {
  return new ListarUsuariosUseCase(
    crearRepositorio(usuarios),
    crearPresencia(enLinea),
  );
}

describe('ListarUsuariosUseCase', () => {
  it('resuelve el rol efectivo de cada usuario', async () => {
    const usuarios = [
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
    ];

    const salida = await crearCaso(usuarios, [1, 2, 3, 4]).execute();

    expect(salida.map((usuario) => usuario.rolEfectivo)).toEqual([
      RolEfectivo.ADMINISTRADOR,
      RolEfectivo.SUPERVISOR,
      RolEfectivo.LOGISTICO,
      RolEfectivo.REPARTIDOR,
    ]);
    expect(salida.every((usuario) => usuario.activo)).toBe(true);
  });

  it('marca en línea solo a los usuarios con presencia activa', async () => {
    const usuarios = [
      crearUsuario({ id: 1 }),
      crearUsuario({ id: 2, correo: 'otro@rutas.local' }),
      crearUsuario({ id: 3, correo: 'tercero@rutas.local' }),
    ];

    const salida = await crearCaso(usuarios, [1, 3]).execute();

    expect(salida.map((usuario) => usuario.activo)).toEqual([
      true,
      false,
      true,
    ]);
  });

  it('marca a todos como desconectados cuando no hay presencia', async () => {
    const salida = await crearCaso([
      crearUsuario({ id: 1 }),
      crearUsuario({ id: 2 }),
    ]).execute();

    expect(salida.every((usuario) => usuario.activo)).toBe(false);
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

    const salida = await crearCaso([coordinador, repartidor]).execute();

    expect(salida[0]?.coordinador).toEqual(coordinador.coordinador);
    expect(salida[0]?.repartidor).toBeNull();
    expect(salida[1]?.repartidor).toEqual(repartidor.repartidor);
    expect(salida[1]?.coordinador).toBeNull();
  });
});
