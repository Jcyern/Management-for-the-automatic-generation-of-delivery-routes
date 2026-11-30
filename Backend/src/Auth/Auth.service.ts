import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import {
  AUTH_REPOSITORY,
  type AuthRepositoryPort,
} from './application/ports/AuthRepositoryPort.js';
import { LoginDto } from './dto/Auth.dto.js';
import { RegisterDto } from './dto/Register.dto.js';
import {
  ESPECIALIDAD_POR_ROL,
  RolEfectivo,
  rolEfectivo,
} from './roles.js';

const BCRYPT_ROUNDS = 12;
const BCRYPT_PREFIX = /^\$2[aby]\$/;

type RolCoordinadorEfectivo = Exclude<
  RolEfectivo,
  RolEfectivo.REPARTIDOR
>;

function requerido<T>(valor: T | undefined, campo: string): T {
  if (valor === undefined) {
    throw new BadRequestException(`${campo} es obligatorio`);
  }
  return valor;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_REPOSITORY)
    private readonly authRepo: AuthRepositoryPort,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.authRepo.buscarPorCorreo(dto.email);

    if (!user) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    const passwordOk = await this.verifyPassword(
      dto.password,
      user.password,
    );

    if (!passwordOk) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    // Migración transparente: si estaba en texto plano, se re-hashea.
    if (!BCRYPT_PREFIX.test(user.password)) {
      await this.authRepo.actualizarPassword(
        user.id,
        await hash(dto.password, BCRYPT_ROUNDS),
      );
    }

    const {
      password: _password,
      coordinador,
      repartidor,
      ...datos
    } = user;

    const rol = rolEfectivo(user);

    const userData =
      rol === RolEfectivo.REPARTIDOR
        ? { ...datos, repartidor }
        : { ...datos, coordinador };

    return {
      user: { ...userData, rolEfectivo: rol },
      access_token: await this.jwt.signAsync({
        sub: user.id,
        email: user.correo,
        rol,
      }),
    };
  }

  async register(dto: RegisterDto) {
    const existe = await this.authRepo.existePorCorreo(dto.email);

    if (existe) {
      throw new ConflictException('El correo ya está registrado');
    }

    const esCoordinador = dto.rol !== RolEfectivo.REPARTIDOR;
    const edad = esCoordinador
      ? null
      : requerido(dto.edad, 'edad');
    const idFlota = esCoordinador
      ? null
      : requerido(dto.idFlota, 'idFlota');
    const especialidad = esCoordinador
      ? ESPECIALIDAD_POR_ROL[dto.rol as RolCoordinadorEfectivo]
      : null;

    const passwordHash = await hash(dto.password, BCRYPT_ROUNDS);

    const creado = await this.authRepo.registrar({
      email: dto.email,
      passwordHash,
      nombre: dto.nombre,
      esCoordinador,
      edad,
      idFlota,
      centrosIds: dto.centrosIds ?? [],
      especialidad,
      centrosCrearIds: dto.centrosCrearIds ?? [],
      centrosValidarIds: dto.centrosValidarIds ?? [],
    });

    return { ...creado, rolEfectivo: dto.rol };
  }

  private async verifyPassword(plain: string, stored: string) {
    if (BCRYPT_PREFIX.test(stored)) {
      return compare(plain, stored);
    }

    // Legado: contraseña en texto plano. Se re-hashea al iniciar sesión.
    return plain === stored;
  }
}
