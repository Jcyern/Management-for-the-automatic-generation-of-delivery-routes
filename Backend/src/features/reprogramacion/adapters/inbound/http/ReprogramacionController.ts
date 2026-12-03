import { Body, Controller, Param, ParseIntPipe, Post, Put, Req } from '@nestjs/common';
import { Roles } from '../../../../auth/adapters/inbound/http/RolesDecorator.js';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import { SolicitarReprogramacionUseCase } from '../../../application/use-cases/SolicitarReprogramacionUseCase.js';
import { ResolverReprogramacionUseCase } from '../../../application/use-cases/ResolverReprogramacionUseCase.js';
import { CrearReprogramacionHttpDto, ResolverReprogramacionHttpDto } from './dto/Reprogramacion.http.dto.js';

@Controller('reprogramaciones')
export class ReprogramacionController {
  constructor(
    private readonly solicitar: SolicitarReprogramacionUseCase,
    private readonly resolver: ResolverReprogramacionUseCase,
  ) {}

  @Post()
  @Roles(RolEfectivo.REPARTIDOR)
  async crearSolicitud(@Body() dto: CrearReprogramacionHttpDto, @Req() req: any) {
    return this.solicitar.execute(dto.idCoordinador, req.user.userId, dto.idPedido);
  }

  @Put(':id')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.ADMINISTRADOR)
  async resolverSolicitud(@Param('id', ParseIntPipe) id: number, @Body() dto: ResolverReprogramacionHttpDto) {
    return this.resolver.execute(id, dto.resultado);
  }
}