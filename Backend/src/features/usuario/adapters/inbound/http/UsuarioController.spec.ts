import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ROLES_KEY } from '../../../../auth/adapters/inbound/http/auth.constants.js';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import type { ListarUsuariosUseCase } from '../../../application/use-cases/ListarUsuariosUseCase.js';
import { UsuarioController } from './UsuarioController.js';

const listarUsuarios = { execute: vi.fn() };

describe('UsuarioController', () => {
  let controller: UsuarioController;
  const reflector = new Reflector();

  beforeEach(() => {
    vi.resetAllMocks();
    controller = new UsuarioController(
      listarUsuarios as unknown as ListarUsuariosUseCase,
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
});
