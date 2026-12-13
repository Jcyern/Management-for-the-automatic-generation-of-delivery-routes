import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import { Roles } from '../../../../auth/adapters/inbound/http/RolesDecorator.js';
import type { AuthenticatedRequest } from '../../../../../shared/adapters/inbound/http/AuthenticatedRequest.js';
import { EliminarUsuarioUseCase } from '../../../application/use-cases/EliminarUsuarioUseCase.js';
import { ListarUsuariosUseCase } from '../../../application/use-cases/ListarUsuariosUseCase.js';

/**
 * HTTP adapter for administrative user management.
 */
@Controller('usuario')
export class UsuarioController {
  constructor(
    private readonly listarUsuarios: ListarUsuariosUseCase,
    private readonly eliminarUsuario: EliminarUsuarioUseCase,
  ) {}

  @Get()
  @Roles(RolEfectivo.ADMINISTRADOR)
  listar() {
    return this.listarUsuarios.execute();
  }

  @Delete(':id')
  @Roles(RolEfectivo.ADMINISTRADOR)
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminar(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ): Promise<void> {
    await this.eliminarUsuario.execute(id, req.user.userId);
  }
}
