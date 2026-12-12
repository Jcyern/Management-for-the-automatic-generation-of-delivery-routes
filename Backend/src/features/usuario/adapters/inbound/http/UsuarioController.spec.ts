import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ROLES_KEY } from '../../../../auth/adapters/inbound/http/auth.constants.js';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import type { AuthenticatedRequest } from '../../../../../shared/adapters/inbound/http/AuthenticatedRequest.js';
import type { EliminarUsuarioUseCase } from '../../../application/use-cases/EliminarUsuarioUseCase.js';
import type { ListarUsuariosUseCase } from '../../../application/use-cases/ListarUsuariosUseCase.js';
import { UsuarioController } from './UsuarioController.js';

const listarUsuarios = { execute: vi.fn() };
const eliminarUsuario = { execute: vi.fn() };

const request = {
  user: { userId: 1, email: 'admin@rutas.local', rol: RolEfectivo.ADMINISTRADOR },
} as AuthenticatedRequest;

describe('UsuarioController', () => {
  let controller: UsuarioController;
  const reflector = new Reflector();

  beforeEach(() => {
    vi.resetAllMocks();
    controller = new UsuarioController(
      listarUsuarios as unknown as ListarUsuariosUseCase,
      eliminarUsuario as unknown as EliminarUsuarioUseCase,
    );
  });

  it('GET /usuario requiere ADMINISTRADOR', () => {
    const handler = Object.getOwnPropertyDescriptor(
      UsuarioController.prototype,
      'listar',
    )?.value as Function;

    expect(reflector.get<RolEfectivo[]>(ROLES_KEY, handler)).toEqual([
      RolEfectivo.ADMINISTRADOR,
    ]);
  });

  it('listar delega en ListarUsuariosUseCase', async () => {
    const usuarios = [{ id: 1, nombre: 'Ana' }];
    listarUsuarios.execute.mockResolvedValue(usuarios);

    await expect(controller.listar()).resolves.toEqual(usuarios);
    expect(listarUsuarios.execute).toHaveBeenCalledWith();
  });

  it('DELETE /usuario/:id requiere ADMINISTRADOR', () => {
    const handler = Object.getOwnPropertyDescriptor(
      UsuarioController.prototype,
      'eliminar',
    )?.value as Function;

    expect(reflector.get<RolEfectivo[]>(ROLES_KEY, handler)).toEqual([
      RolEfectivo.ADMINISTRADOR,
    ]);
  });

  it('eliminar delega el identificador y el administrador autenticado', async () => {
    eliminarUsuario.execute.mockResolvedValue(undefined);

    await expect(controller.eliminar(7, request)).resolves.toBeUndefined();
    expect(eliminarUsuario.execute).toHaveBeenCalledWith(7, 1);
  });
});
