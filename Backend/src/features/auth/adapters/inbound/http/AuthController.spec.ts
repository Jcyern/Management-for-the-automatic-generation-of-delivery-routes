import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RolEfectivo } from '../../../domain/RolEfectivo.js';
import type { LoginUseCase } from '../../../application/use-cases/LoginUseCase.js';
import type { RegisterUseCase } from '../../../application/use-cases/RegisterUseCase.js';
import { AuthController } from './AuthController.js';
import { ROLES_KEY } from './auth.constants.js';

const loginUseCase = { execute: vi.fn() };
const registerUseCase = { execute: vi.fn() };

describe('AuthController register', () => {
  let controller: AuthController;
  const reflector = new Reflector();

  beforeEach(() => {
    vi.resetAllMocks();
    controller = new AuthController(
      loginUseCase as unknown as LoginUseCase,
      registerUseCase as unknown as RegisterUseCase,
    );
  });

  it('POST /auth/register requiere ADMINISTRADOR', () => {
    const handler = Object.getOwnPropertyDescriptor(
      AuthController.prototype,
      'register',
    )?.value as Function;

    expect(reflector.get<RolEfectivo[]>(ROLES_KEY, handler)).toEqual([
      RolEfectivo.ADMINISTRADOR,
    ]);
  });

  it('transfiere todos los campos opcionales al caso de uso', async () => {
    registerUseCase.execute.mockResolvedValue({ id: 1 });

    await controller.register({
      email: 'repartidor@rutas.local',
      password: 'Secreta123',
      nombre: 'Repartidor',
      rol: RolEfectivo.REPARTIDOR,
      edad: 30,
      idFlota: 2,
      centrosIds: [1],
    });

    expect(registerUseCase.execute).toHaveBeenCalledWith({
      email: 'repartidor@rutas.local',
      password: 'Secreta123',
      nombre: 'Repartidor',
      rol: RolEfectivo.REPARTIDOR,
      edad: 30,
      idFlota: 2,
      centrosIds: [1],
    });
  });
});
