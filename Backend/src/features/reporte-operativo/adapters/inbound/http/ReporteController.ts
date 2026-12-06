import { Controller, Get, Query, Req } from '@nestjs/common';
import { Roles } from '../../../../auth/adapters/inbound/http/RolesDecorator.js';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import type {
  ContextoReporte,
  ReporteFiltroInput,
} from '../../../application/dto/ReporteDtos.js';
import { CompararRutasUseCase } from '../../../application/use-cases/CompararRutasUseCase.js';
import { ListarPedidosMasGestionadosUseCase } from '../../../application/use-cases/ListarPedidosMasGestionadosUseCase.js';
import { ListarRutasPorCentroUseCase } from '../../../application/use-cases/ListarRutasPorCentroUseCase.js';
import { ListarRutasValidadasUseCase } from '../../../application/use-cases/ListarRutasValidadasUseCase.js';
import { ObtenerRendimientoRepartidoresUseCase } from '../../../application/use-cases/ObtenerRendimientoRepartidoresUseCase.js';
import { ComparativaQueryDto } from './dto/ComparativaQueryDto.js';
import { ReporteQueryDto } from './dto/ReporteQueryDto.js';

interface PeticionAutenticada {
  user: { userId: number; rol: RolEfectivo };
}

function fechaHastaFinDelDia(valor?: string): Date | undefined {
  if (!valor) return undefined;

  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return undefined;

  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    fecha.setUTCHours(23, 59, 59, 999);
  }

  return fecha;
}

/**
 * HTTP adapter for the operational reports consumed by the dashboard.
 */
@Controller('reportes')
export class ReporteController {
  constructor(
    private readonly rutasPorCentro: ListarRutasPorCentroUseCase,
    private readonly pedidosMasGestionados: ListarPedidosMasGestionadosUseCase,
    private readonly rutasValidadas: ListarRutasValidadasUseCase,
    private readonly rendimientoRepartidores: ObtenerRendimientoRepartidoresUseCase,
    private readonly compararRutas: CompararRutasUseCase,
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

  @Get('pedidos-mas-gestionados')
  @Roles(RolEfectivo.ADMINISTRADOR, RolEfectivo.SUPERVISOR)
  listarPedidosMasGestionados(
    @Query() query: ReporteQueryDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.pedidosMasGestionados.execute(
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
    const fechaDesde = query.fechaDesde
      ? new Date(query.fechaDesde)
      : undefined;
    const fechaHasta = fechaHastaFinDelDia(query.fechaHasta);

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
