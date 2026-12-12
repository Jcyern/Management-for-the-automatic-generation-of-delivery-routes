import { CredencialesInvalidasError } from '../../domain/AuthErrors.js';
import {
  calcularRolEfectivo,
  RolEfectivo,
} from '../../domain/RolEfectivo.js';
import type {
  LoginInput,
  LoginOutput,
  UsuarioAutenticado,
} from '../dto/AuthDtos.js';
import type { AuthRepositoryPort } from '../ports/AuthRepositoryPort.js';
import type { PasswordHasherPort } from '../ports/PasswordHasherPort.js';
import type { TokenGeneratorPort } from '../ports/TokenGeneratorPort.js';

/**
 * Authenticates a user and issues a JWT for the resulting session.
 */
export class LoginUseCase {
  constructor(
    private readonly usuarios: AuthRepositoryPort,
    private readonly hasher: PasswordHasherPort,
    private readonly tokens: TokenGeneratorPort,
  ) {}

  /**
   * Validates credentials, migrates legacy passwords if needed, and returns
   * the public user data together with a signed access token.
   *
   * @param input Login credentials.
   * @returns Authenticated user data and access token.
   * @throws {CredencialesInvalidasError} When the credentials are invalid.
   */
  async execute(input: LoginInput): Promise<LoginOutput> {
    const usuario = await this.usuarios.buscarPorCorreo(input.email);

    if (!usuario || usuario.eliminadoEn) {
      throw new CredencialesInvalidasError();
    }

    const passwordOk = await this.hasher.verify(
      input.password,
      usuario.password,
    );

    if (!passwordOk) {
      throw new CredencialesInvalidasError();
    }

    if (this.hasher.needsRehash(usuario.password)) {
      await this.usuarios.actualizarPassword(
        usuario.id,
        await this.hasher.hash(input.password),
      );
    }

    const rolEfectivo = calcularRolEfectivo(usuario);
    const {
      password: _password,
      eliminadoEn: _eliminadoEn,
      coordinador,
      repartidor,
      ...datos
    } = usuario;

    const user: UsuarioAutenticado =
      rolEfectivo === RolEfectivo.REPARTIDOR
        ? { ...datos, repartidor, rolEfectivo }
        : { ...datos, coordinador, rolEfectivo };

    return {
      user,
      accessToken: await this.tokens.generate({
        sub: usuario.id,
        email: usuario.correo,
        rol: rolEfectivo,
      }),
    };
  }
}
