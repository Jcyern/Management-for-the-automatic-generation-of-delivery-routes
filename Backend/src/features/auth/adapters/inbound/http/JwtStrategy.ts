import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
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
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') ?? JWT_SECRET_FALLBACK,
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    return {
      userId: payload.sub,
      email: payload.email,
      rol: payload.rol,
    };
  }
}
