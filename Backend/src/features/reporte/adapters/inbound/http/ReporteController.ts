import { Body, Controller, Get, Param, ParseIntPipe, Post, Req } from '@nestjs/common';
import { Roles } from '../../../../auth/adapters/inbound/http/RolesDecorator.js';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import { CrearReporteUseCase } from '../../../application/use-cases/CrearReporteUseCase.js';
import { GenerarReportesAnaliticosUseCase } from '../../../application/use-cases/GenerarReportesAnaliticosUseCase.js';
import { ListarReportesUseCase } from '../../../application/use-cases/ListarReportesUseCase.js';
import { ObtenerReporteUseCase } from '../../../application/use-cases/ObtenerReporteUseCase.js';
import { CrearReporteHttpDto } from './dto/Reporte.http.dto.js';

@Controller('reporte')
export class ReporteController {
  constructor(
    private readonly crearReporte: CrearReporteUseCase,
    private readonly analiticas: GenerarReportesAnaliticosUseCase,
    private readonly listarReportes: ListarReportesUseCase,
    private readonly obtenerReporte: ObtenerReporteUseCase,
  ) {}

  @Post('entrega')
  @Roles(RolEfectivo.REPARTIDOR)
  async registrarEntrega(@Body() dto: CrearReporteHttpDto, @Req() req: any) {
    return this.crearReporte.execute(
      dto.idRuta,
      req.user.userId,
      dto.entregado,
      dto.enTiempo,
      dto.descripcion,
    );
  }

  @Get('analiticas/rutas-centro/:idCentro')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.SUPERVISOR, RolEfectivo.ADMINISTRADOR)
  async getRutasCentro(@Param('idCentro', ParseIntPipe) id: number) {
    return this.analiticas.rutasPorCentro(id);
  }

  @Get('analitica/pedidos-gestionados/:idCentro')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.SUPERVISOR, RolEfectivo.ADMINISTRADOR)
  async getPedidosGestionados(@Param('idCentro', ParseIntPipe) id: number) {
    return this.analiticas.pedidosMasGestionados(id);
  }

  @Get('analitica/rutas-validadas')
  @Roles(RolEfectivo.SUPERVISOR, RolEfectivo.ADMINISTRADOR)
  async getRutasValidadas(@Req() req: any) {
    // El ususario puede ver las validaciones que el hizo
    return this.analiticas.rutasValidadas(req.user.userId);
  }

  @Get('analitica/top-incumplimiento')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.SUPERVISOR, RolEfectivo.ADMINISTRADOR)
  async getTopIncumplimiento() {
    return this.analiticas.topIncumplimiento();
  }

  @Get()
  async listar(@Req() req: any) {
    const {userId, rol} = req.user;
    return this.listarReportes.execute(rol, userId);
  }

  @Get(':id')
  async obtener(@Param('id', ParseIntPipe) id: number){
    return this.obtenerReporte.execute(id);
  }
}