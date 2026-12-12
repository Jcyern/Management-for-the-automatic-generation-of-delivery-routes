import {
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PresenciaService } from '../../../../../presencia/presencia.service.js';
import type { AuthenticatedUser } from '../../../../../shared/adapters/inbound/http/AuthenticatedRequest.js';
import { RolEfectivo } from '../../../domain/RolEfectivo.js';
import { JWT_SECRET_FALLBACK } from './auth.constants.js';

export interface JwtPayload {
  sub: number;
  email: string;
  rol: RolEfectivo;
}

/**
 * Passport strategy that validates bearer tokens and exposes the payload.
 *
 * Every successful validation also renews the user's presence mark, so the
 * administrative user list can tell who is actually using the application.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(
    config: ConfigService,
    private readonly presencia: PresenciaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') ?? JWT_SECRET_FALLBACK,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    try {
      if (await this.presencia.estaRevocado(payload.sub)) {
        throw new UnauthorizedException('La sesión ya no es válida');
      }

      await this.presencia.marcarActividad(payload.sub);
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      // Presence is auxiliary: a Redis failure must not reject the request.
      this.logger.warn(
        `No se pudo registrar la presencia del usuario ${payload.sub}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    return {
      userId: payload.sub,
      email: payload.email,
      rol: payload.rol,
    };
  }
}
