import { Body, Controller, Post } from '@nestjs/common';
import { RolEfectivo } from '../../../domain/RolEfectivo.js';
import { LoginUseCase } from '../../../application/use-cases/LoginUseCase.js';
import { RegisterUseCase } from '../../../application/use-cases/RegisterUseCase.js';
import { Public } from './PublicDecorator.js';
import { Roles } from './RolesDecorator.js';
import { LoginDto, RegisterDto } from './dto/Auth.http.dto.js';

/**
 * HTTP adapter for authentication routes.
 */
@Controller('auth')
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly registerUseCase: RegisterUseCase,
  ) {}

  @Public()
  @Post('login')
  async login(@Body() dto: LoginDto) {
    const { user, accessToken } = await this.loginUseCase.execute({
      email: dto.email,
      password: dto.password,
    });

    return { user, access_token: accessToken };
  }

  @Post('register')
  @Roles(RolEfectivo.ADMINISTRADOR)
  register(@Body() dto: RegisterDto) {
    return this.registerUseCase.execute({
      email: dto.email,
      password: dto.password,
      nombre: dto.nombre,
      rol: dto.rol,
      ...(dto.edad !== undefined ? { edad: dto.edad } : {}),
      ...(dto.idFlota !== undefined ? { idFlota: dto.idFlota } : {}),
      ...(dto.centrosIds !== undefined
        ? { centrosIds: dto.centrosIds }
        : {}),
      ...(dto.centrosCrearIds !== undefined
        ? { centrosCrearIds: dto.centrosCrearIds }
        : {}),
      ...(dto.centrosValidarIds !== undefined
        ? { centrosValidarIds: dto.centrosValidarIds }
        : {}),
    });
  }
}

/**
 * Deprecated alias used by the current frontend before it migrated to
 * `POST /auth/login`.
 */
@Controller()
export class LegacyAuthController {
  constructor(private readonly loginUseCase: LoginUseCase) {}

  @Public()
  @Post('SignIn')
  async signIn(@Body() dto: LoginDto) {
    const { user } = await this.loginUseCase.execute({
      email: dto.email,
      password: dto.password,
    });

    return user;
  }
}
