import { Controller, Get } from '@nestjs/common';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import { Roles } from '../../../../auth/adapters/inbound/http/RolesDecorator.js';
import { ListarUsuariosUseCase } from '../../../application/use-cases/ListarUsuariosUseCase.js';

/**
 * HTTP adapter for administrative user management.
 */
@Controller('usuario')
export class UsuarioController {
  constructor(private readonly listarUsuarios: ListarUsuariosUseCase) {}

  @Get()
  @Roles(RolEfectivo.ADMINISTRADOR)
  listar() {
    return this.listarUsuarios.execute();
  }
}
