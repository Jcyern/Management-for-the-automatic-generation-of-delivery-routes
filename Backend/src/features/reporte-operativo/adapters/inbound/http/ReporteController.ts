import { Controller, Get, Query, Req } from '@nestjs/common';
import { Roles } from '../../../../auth/adapters/inbound/http/RolesDecorator.js';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import type {
  ContextoReporte,
  ReporteFiltroInput,
} from '../../../application/dto/ReporteDtos.js';
import { CompararReprogramadoresUseCase } from '../../../application/use-cases/CompararReprogramadoresUseCase.js';
import { CompararRutasUseCase } from '../../../application/use-cases/CompararRutasUseCase.js';
import { ListarRutasPorCentroUseCase } from '../../../application/use-cases/ListarRutasPorCentroUseCase.js';
import { ListarRutasValidadasUseCase } from '../../../application/use-cases/ListarRutasValidadasUseCase.js';
import { ObtenerPedidosPorTipoUrgenciaUseCase } from '../../../application/use-cases/ObtenerPedidosPorTipoUrgenciaUseCase.js';
import { ObtenerRendimientoRepartidoresUseCase } from '../../../application/use-cases/ObtenerRendimientoRepartidoresUseCase.js';
import { ObtenerTopIncumplimientoUseCase } from '../../../application/use-cases/ObtenerTopIncumplimientoUseCase.js';
import { ComparativaQueryDto } from './dto/ComparativaQueryDto.js';
import { ReporteQueryDto } from './dto/ReporteQueryDto.js';
import {
  parseFechaDesde,
  parseFechaHasta,
  validarRango,
} from './fechasReporte.js';

interface PeticionAutenticada {
  user: { userId: number; rol: RolEfectivo };
}

/**
 * HTTP adapter for the operational reports consumed by the dashboard.
 */
@Controller('reportes')
export class ReporteController {
  constructor(
    private readonly rutasPorCentro: ListarRutasPorCentroUseCase,
    private readonly pedidosPorTipoUrgencia: ObtenerPedidosPorTipoUrgenciaUseCase,
    private readonly rutasValidadas: ListarRutasValidadasUseCase,
    private readonly rendimientoRepartidores: ObtenerRendimientoRepartidoresUseCase,
    private readonly compararRutas: CompararRutasUseCase,
    private readonly topIncumplimiento: ObtenerTopIncumplimientoUseCase,
    private readonly comparacionReprogramadores: CompararReprogramadoresUseCase,
  ) {}

  @Get('rutas-por-centro')
  @Roles(RolEfectivo.ADMINISTRADOR, RolEfectivo.SUPERVISOR)
  listarRutasPorCentro(
    @Query() query: ReporteQueryDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.rutasPorCentro.execute(
      this.filtro(query),
      this.contexto(req),
    );
  }

  @Get('pedidos-por-tipo-urgencia')
  @Roles(RolEfectivo.ADMINISTRADOR, RolEfectivo.SUPERVISOR)
  obtenerPedidosPorTipoUrgencia(
    @Query() query: ReporteQueryDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.pedidosPorTipoUrgencia.execute(
      this.filtro(query),
      this.contexto(req),
    );
  }

  @Get('top-incumplimiento')
  @Roles(RolEfectivo.ADMINISTRADOR, RolEfectivo.SUPERVISOR)
  listarTopIncumplimiento(
    @Query() query: ReporteQueryDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.topIncumplimiento.execute(
      this.filtro(query),
      this.contexto(req),
    );
  }

  @Get('comparacion-reprogramadores')
  @Roles(RolEfectivo.ADMINISTRADOR, RolEfectivo.SUPERVISOR)
  compararReprogramadores(
    @Query() query: ReporteQueryDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.comparacionReprogramadores.execute(
      this.filtro(query),
      this.contexto(req),
    );
  }

  @Get('rutas-validadas')
  @Roles(RolEfectivo.ADMINISTRADOR, RolEfectivo.SUPERVISOR)
  listarRutasValidadas(
    @Query() query: ReporteQueryDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.rutasValidadas.execute(
      this.filtro(query),
      this.contexto(req),
    );
  }

  @Get('comparativa')
  @Roles(RolEfectivo.ADMINISTRADOR, RolEfectivo.SUPERVISOR)
  comparar(
    @Query() query: ComparativaQueryDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.compararRutas.execute(query.centros, this.contexto(req));
  }

  @Get('rendimiento-repartidores')
  @Roles(RolEfectivo.ADMINISTRADOR, RolEfectivo.SUPERVISOR)
  listarRendimientoRepartidores(
    @Query() query: ReporteQueryDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.rendimientoRepartidores.execute(
      this.filtro(query),
      this.contexto(req),
    );
  }

  private filtro(query: ReporteQueryDto): ReporteFiltroInput {
    const fechaDesde = parseFechaDesde(query.fechaDesde);
    const fechaHasta = parseFechaHasta(query.fechaHasta);
    validarRango(fechaDesde, fechaHasta);

    return {
      ...(query.idCentro !== undefined ? { idCentro: query.idCentro } : {}),
      ...(fechaDesde ? { fechaDesde } : {}),
      ...(fechaHasta ? { fechaHasta } : {}),
      ...(query.prioridad ? { prioridad: query.prioridad } : {}),
    };
  }

  private contexto(req: PeticionAutenticada): ContextoReporte {
    return {
      idUsuario: req.user.userId,
      esAdmin: req.user.rol === RolEfectivo.ADMINISTRADOR,
    };
  }
}
