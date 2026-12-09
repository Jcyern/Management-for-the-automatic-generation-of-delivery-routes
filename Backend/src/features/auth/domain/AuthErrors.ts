import {
  AutenticacionFallida,
  Conflicto,
  ReglaDeNegocioViolada,
} from '../../../shared/domain/DomainError.js';

/**
 * Raised when the supplied credentials do not identify a valid session.
 */
export class CredencialesInvalidasError extends AutenticacionFallida {
  constructor() {
    super('Credenciales incorrectas');
  }
}

/**
 * Raised when a registration attempts to reuse an existing email.
 */
export class CorreoYaRegistradoError extends Conflicto {
  constructor() {
    super('El correo ya está registrado');
  }
}

/**
 * Raised when a required registration field is missing.
 */
export class DatosRegistroInvalidosError extends ReglaDeNegocioViolada {
  constructor(campo: string) {
    super(`${campo} es obligatorio`);
  }
}
