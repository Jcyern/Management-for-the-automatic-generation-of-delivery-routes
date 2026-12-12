import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PresenciaModule } from '../../presencia/presencia.module.js';
import { PrismaModule } from '../../prismaModule/prisma.module.js';
import {
  AuthController,
  LegacyAuthController,
} from './adapters/inbound/http/AuthController.js';
import { JwtAuthGuard } from './adapters/inbound/http/JwtAuthGuard.js';
import { JwtStrategy } from './adapters/inbound/http/JwtStrategy.js';
import { JwtTokenAdapter } from './adapters/inbound/http/JwtTokenAdapter.js';
import { RolesGuard } from './adapters/inbound/http/RolesGuard.js';
import { JWT_SECRET_FALLBACK } from './adapters/inbound/http/auth.constants.js';
import { BcryptPasswordHasher } from './adapters/outbound/security/BcryptPasswordHasher.js';
import { PrismaAuthRepository } from './adapters/outbound/prisma/PrismaAuthRepository.js';
import type { AuthRepositoryPort } from './application/ports/AuthRepositoryPort.js';
import { AUTH_REPOSITORY } from './application/ports/AuthRepositoryPort.js';
import type { PasswordHasherPort } from './application/ports/PasswordHasherPort.js';
import { PASSWORD_HASHER } from './application/ports/PasswordHasherPort.js';
import type { TokenGeneratorPort } from './application/ports/TokenGeneratorPort.js';
import { TOKEN_GENERATOR } from './application/ports/TokenGeneratorPort.js';
import { LoginUseCase } from './application/use-cases/LoginUseCase.js';
import { RegisterUseCase } from './application/use-cases/RegisterUseCase.js';

/**
 * Composition root for authentication use cases and their adapters.
 */
@Module({
  imports: [
    PrismaModule,
    PresenciaModule,
    PassportModule,
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');

        if (!secret && process.env.NODE_ENV === 'production') {
          throw new Error('JWT_SECRET no está configurado');
        }

        return {
          secret: secret ?? JWT_SECRET_FALLBACK,
          signOptions: { expiresIn: '1d' },
        };
      },
    }),
  ],
  controllers: [AuthController, LegacyAuthController],
  providers: [
    { provide: AUTH_REPOSITORY, useClass: PrismaAuthRepository },
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
    { provide: TOKEN_GENERATOR, useClass: JwtTokenAdapter },
    {
      provide: LoginUseCase,
      useFactory: (
        usuarios: AuthRepositoryPort,
        hasher: PasswordHasherPort,
        tokens: TokenGeneratorPort,
      ) => new LoginUseCase(usuarios, hasher, tokens),
      inject: [AUTH_REPOSITORY, PASSWORD_HASHER, TOKEN_GENERATOR],
    },
    {
      provide: RegisterUseCase,
      useFactory: (
        usuarios: AuthRepositoryPort,
        hasher: PasswordHasherPort,
      ) => new RegisterUseCase(usuarios, hasher),
      inject: [AUTH_REPOSITORY, PASSWORD_HASHER],
    },
    JwtStrategy,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [LoginUseCase, RegisterUseCase, JwtModule],
})
export class AuthModule {}
