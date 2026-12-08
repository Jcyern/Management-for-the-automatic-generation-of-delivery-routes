import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prismaModule/prisma.module.js';
import { UsuarioController } from './adapters/inbound/http/UsuarioController.js';
import { PrismaUsuarioRepository } from './adapters/outbound/prisma/PrismaUsuarioRepository.js';
import type { UsuarioRepositoryPort } from './application/ports/UsuarioRepositoryPort.js';
import { USUARIO_REPOSITORY } from './application/ports/UsuarioRepositoryPort.js';
import { ListarUsuariosUseCase } from './application/use-cases/ListarUsuariosUseCase.js';

@Module({
  imports: [PrismaModule],
  controllers: [UsuarioController],
  providers: [
    { provide: USUARIO_REPOSITORY, useClass: PrismaUsuarioRepository },
    {
      provide: ListarUsuariosUseCase,
      useFactory: (usuarios: UsuarioRepositoryPort) =>
        new ListarUsuariosUseCase(usuarios),
      inject: [USUARIO_REPOSITORY],
    },
  ],
})
export class UsuarioHexModule {}
