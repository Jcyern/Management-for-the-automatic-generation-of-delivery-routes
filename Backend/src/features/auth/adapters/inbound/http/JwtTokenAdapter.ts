import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type {
  TokenGeneratorPort,
  TokenPayload,
} from '../../../application/ports/TokenGeneratorPort.js';

@Injectable()
export class JwtTokenAdapter implements TokenGeneratorPort {
  constructor(private readonly jwt: JwtService) {}

  generate(payload: TokenPayload): Promise<string> {
    return this.jwt.signAsync(payload);
  }
}
