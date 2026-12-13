import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../../../../../shared/adapters/inbound/http/AuthenticatedRequest.js';
import { Roles } from '../../../../auth/adapters/inbound/http/RolesDecorator.js';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import { ListarReprogramacionesUseCase } from '../../../application/use-cases/ListarReprogramacionesUseCase.js';
import { ResolverReprogramacionUseCase } from '../../../application/use-cases/ResolverReprogramacionUseCase.js';
import { SolicitarReprogramacionUseCase } from '../../../application/use-cases/SolicitarReprogramacionUseCase.js';
import {
  CrearReprogramacionHttpDto,
  ResolverReprogramacionHttpDto,
} from './dto/Reprogramacion.http.dto.js';

/** HTTP adapter for delivery reschedule requests. */
@Controller('reprogramaciones')
export class ReprogramacionController {
  constructor(
    private readonly solicitar: SolicitarReprogramacionUseCase,
    private readonly resolver: ResolverReprogramacionUseCase,
    private readonly listar: ListarReprogramacionesUseCase,
  ) {}

  /**
   * Lists the requests visible to the authenticated role.
   *
   * @param req Authenticated request with the effective role.
   * @returns Requests scoped to the driver, coordinator or administrator.
   */
  @Get()
  @Roles(
    RolEfectivo.REPARTIDOR,
    RolEfectivo.LOGISTICO,
    RolEfectivo.ADMINISTRADOR,
  )
  listarSolicitudes(@Req() req: AuthenticatedRequest) {
    return this.listar.execute(req.user.userId, req.user.rol);
  }

  /**
   * Creates a reschedule request for every order of a driver's route stop.
   *
   * @param dto Stop identifier.
   * @param req Authenticated request with the driver identity.
   * @returns The persisted pending requests.
   */
  @Post('parada')
  @Roles(RolEfectivo.REPARTIDOR)
  crearSolicitud(
    @Body() dto: CrearReprogramacionHttpDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.solicitar.execute(dto.idParada, req.user.userId);
  }

  /**
   * Resolves a pending request and applies the effect to the whole stop.
   *
   * @param id Request identifier.
   * @param dto Coordinator decision and, on approval, the new date.
   * @param req Authenticated request used to enforce ownership.
   * @returns The updated request.
   */
  @Put(':id')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.ADMINISTRADOR)
  resolverSolicitud(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ResolverReprogramacionHttpDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.resolver.execute(
      id,
      dto.resultado,
      req.user.userId,
      req.user.rol,
      dto.fechaReprogramada,
    );
  }
}
