import {
  CorreoYaRegistradoError,
  DatosRegistroInvalidosError,
} from '../../domain/AuthErrors.js';
import {
  ESPECIALIDAD_POR_ROL,
  RolEfectivo,
} from '../../domain/RolEfectivo.js';
import type {
  RegisterInput,
  RegisterOutput,
} from '../dto/AuthDtos.js';
import type {
  AuthRepositoryPort,
  DatosRegistroUsuario,
} from '../ports/AuthRepositoryPort.js';
import type { PasswordHasherPort } from '../ports/PasswordHasherPort.js';

function requerido<T>(valor: T | undefined, campo: string): T {
  if (valor === undefined) {
    throw new DatosRegistroInvalidosError(campo);
  }

  return valor;
}

/**
 * Creates a user and its role-specific profile in a single transaction.
 */
export class RegisterUseCase {
  constructor(
    private readonly usuarios: AuthRepositoryPort,
    private readonly hasher: PasswordHasherPort,
  ) {}

  /**
   * Registers a delivery driver or coordinator and returns its public data.
   *
   * @param input Registration data.
   * @returns The created user with its effective role.
   * @throws {CorreoYaRegistradoError} When the email is already registered.
   * @throws {DatosRegistroInvalidosError} When a required field is missing.
   */
  async execute(input: RegisterInput): Promise<RegisterOutput> {
    const existe = await this.usuarios.buscarPorCorreo(input.email);

    if (existe) {
      throw new CorreoYaRegistradoError();
    }

    const password = await this.hasher.hash(input.password);
    const base = {
      correo: input.email,
      password,
      nombre: input.nombre,
    };

    let datos: DatosRegistroUsuario;

    if (input.rol === RolEfectivo.REPARTIDOR) {
      datos = {
        ...base,
        tipo: 'REPARTIDOR',
        edad: requerido(input.edad, 'edad'),
        idFlota: requerido(input.idFlota, 'idFlota'),
        centrosIds: input.centrosIds ?? [],
      };
    } else {
      datos = {
        ...base,
        tipo: 'COORDINADOR',
        especialidad: ESPECIALIDAD_POR_ROL[input.rol],
        rolEfectivo: input.rol,
        centrosCrearIds: input.centrosCrearIds ?? [],
        centrosValidarIds: input.centrosValidarIds ?? [],
      };
    }

    const creado = await this.usuarios.registrarUsuario(datos);

    return { ...creado, rolEfectivo: input.rol };
  }
}
