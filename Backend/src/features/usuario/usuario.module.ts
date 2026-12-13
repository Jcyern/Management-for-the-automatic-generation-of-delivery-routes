import { Module } from '@nestjs/common';
import { PresenciaModule } from '../../presencia/presencia.module.js';
import { PrismaModule } from '../../prismaModule/prisma.module.js';
import { UsuarioController } from './adapters/inbound/http/UsuarioController.js';
import { PrismaUsuarioRepository } from './adapters/outbound/prisma/PrismaUsuarioRepository.js';
import { RedisPresenciaUsuarioAdapter } from './adapters/outbound/redis/RedisPresenciaUsuarioAdapter.js';
import type { PresenciaUsuarioPort } from './application/ports/PresenciaUsuarioPort.js';
import { PRESENCIA_USUARIO_PORT } from './application/ports/PresenciaUsuarioPort.js';
import type { UsuarioRepositoryPort } from './application/ports/UsuarioRepositoryPort.js';
import { USUARIO_REPOSITORY } from './application/ports/UsuarioRepositoryPort.js';
import { EliminarUsuarioUseCase } from './application/use-cases/EliminarUsuarioUseCase.js';
import { ListarUsuariosUseCase } from './application/use-cases/ListarUsuariosUseCase.js';

@Module({
  imports: [PrismaModule, PresenciaModule],
  controllers: [UsuarioController],
  providers: [
    { provide: USUARIO_REPOSITORY, useClass: PrismaUsuarioRepository },
    { provide: PRESENCIA_USUARIO_PORT, useClass: RedisPresenciaUsuarioAdapter },
    {
      provide: ListarUsuariosUseCase,
      useFactory: (
        usuarios: UsuarioRepositoryPort,
        presencia: PresenciaUsuarioPort,
      ) => new ListarUsuariosUseCase(usuarios, presencia),
      inject: [USUARIO_REPOSITORY, PRESENCIA_USUARIO_PORT],
    },
    {
      provide: EliminarUsuarioUseCase,
      useFactory: (
        usuarios: UsuarioRepositoryPort,
        presencia: PresenciaUsuarioPort,
      ) => new EliminarUsuarioUseCase(usuarios, presencia),
      inject: [USUARIO_REPOSITORY, PRESENCIA_USUARIO_PORT],
    },
  ],
})
export class UsuarioHexModule {}
