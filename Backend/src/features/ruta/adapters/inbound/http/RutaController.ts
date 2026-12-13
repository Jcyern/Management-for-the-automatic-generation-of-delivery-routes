import {
  Body,
  Controller,
  Delete,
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
import { ActualizarRutaUseCase } from '../../../application/use-cases/ActualizarRutaUseCase.js';
import { AsignarRutaUseCase } from '../../../application/use-cases/AsignarRutaUseCase.js';
import { EliminarRutaUseCase } from '../../../application/use-cases/EliminarRutaUseCase.js';
import { GenerarRutaUseCase } from '../../../application/use-cases/GenerarRutaUseCase.js';
import { IniciarRutaUseCase } from '../../../application/use-cases/IniciarRutaUseCase.js';
import { ListarMisRutasUseCase } from '../../../application/use-cases/ListarMisRutasUseCase.js';
import { ListarRutasPorCentroUseCase } from '../../../application/use-cases/ListarRutasPorCentroUseCase.js';
import { ListarRutasUseCase } from '../../../application/use-cases/ListarRutasUseCase.js';
import { ObtenerGeometriaRutaUseCase } from '../../../application/use-cases/ObtenerGeometriaRutaUseCase.js';
import { ObtenerRutaUseCase } from '../../../application/use-cases/ObtenerRutaUseCase.js';
import { RegistrarEntregaUseCase } from '../../../application/use-cases/RegistrarEntregaUseCase.js';
import { SolicitarCambioRutaUseCase } from '../../../application/use-cases/SolicitarCambioRutaUseCase.js';
import { TerminarRutaUseCase } from '../../../application/use-cases/TerminarRutaUseCase.js';
import { ValidarRutaUseCase } from '../../../application/use-cases/ValidarRutaUseCase.js';
import {
  AsignarRutaHttpDto,
  CreateRutaHttpDto,
  RegistrarEntregaHttpDto,
  SolicitarCambioRutaHttpDto,
  UpdateRutaHttpDto,
  ValidarRutaHttpDto,
} from './dto/Ruta.http.dto.js';

/**
 * Adaptador HTTP del contexto Ruta. La ruta pública `/ruta` y los roles se
 * mantienen intactos para conservar el contrato existente.
 */
@Controller('ruta')
export class RutaController {
  constructor(
    private readonly generar: GenerarRutaUseCase,
    private readonly listar: ListarRutasUseCase,
    private readonly obtener: ObtenerRutaUseCase,
    private readonly actualizar: ActualizarRutaUseCase,
    private readonly eliminar: EliminarRutaUseCase,
    private readonly listarPorCentro: ListarRutasPorCentroUseCase,
    private readonly listarMisRutas: ListarMisRutasUseCase,
    private readonly asignar: AsignarRutaUseCase,
    private readonly validar: ValidarRutaUseCase,
    private readonly iniciar: IniciarRutaUseCase,
    private readonly terminar: TerminarRutaUseCase,
    private readonly registrar: RegistrarEntregaUseCase,
    private readonly solicitarCambio: SolicitarCambioRutaUseCase,
    private readonly geometria: ObtenerGeometriaRutaUseCase,
  ) {}

  @Post()
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.ADMINISTRADOR)
  create(@Body() dto: CreateRutaHttpDto) {
    return this.generar.execute({
      pedidosIds: dto.pedidosIds,
      idLogistico: dto.idLogistico,
      idVehiculo: dto.idVehiculo,
      fechaRealizacion: dto.fechaRealizacion,
      ...(dto.idCentro !== undefined ? { idCentro: dto.idCentro } : {}),
      ...(dto.criterio !== undefined ? { criterio: dto.criterio } : {}),
      ...(dto.idReporte !== undefined ? { idReporte: dto.idReporte } : {}),
    });
  }

  @Get()
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.SUPERVISOR, RolEfectivo.ADMINISTRADOR)
  findAll() {
    return this.listar.execute();
  }

  @Get('centro/:idCentro')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.SUPERVISOR, RolEfectivo.ADMINISTRADOR)
  findByCentro(@Param('idCentro', ParseIntPipe) idCentro: number, @Req() req: AuthenticatedRequest) {
    return this.listarPorCentro.execute(idCentro, req.user.userId);
  }

  @Get('mis-rutas')
  @Roles(RolEfectivo.REPARTIDOR)
  getMisRutas(@Req() req: AuthenticatedRequest) {
    return this.listarMisRutas.execute(req.user.userId);
  }

  @Get(':id/geometria')
  getGeometria(@Param('id', ParseIntPipe) id: number) {
    return this.geometria.execute(id);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.obtener.execute(id);
  }

  @Put(':id')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.SUPERVISOR, RolEfectivo.ADMINISTRADOR)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRutaHttpDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.actualizar.execute(
      id,
      {
        ...(dto.fechaRealizacion !== undefined
          ? { fechaRealizacion: dto.fechaRealizacion }
          : {}),
        ...(dto.estado !== undefined ? { estado: dto.estado } : {}),
        ...(dto.proporcionPedidosTipoEntrega !== undefined
          ? { proporcionPedidosTipoEntrega: dto.proporcionPedidosTipoEntrega }
          : {}),
        ...(dto.cantidadTotalPedidos !== undefined
          ? { cantidadTotalPedidos: dto.cantidadTotalPedidos }
          : {}),
        ...(dto.idReporte !== undefined ? { idReporte: dto.idReporte } : {}),
        ...(dto.zonasIds !== undefined ? { zonasIds: dto.zonasIds } : {}),
        ...(dto.pedidosIds !== undefined ? { pedidosIds: dto.pedidosIds } : {}),
      },
      req.user.userId,
      req.user.rol,
    );
  }

  @Delete(':id')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.SUPERVISOR, RolEfectivo.ADMINISTRADOR)
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: AuthenticatedRequest) {
    return this.eliminar.execute(id, req.user.userId, req.user.rol);
  }

  @Put(':id/solicitud-cambio')
  @Roles(RolEfectivo.SUPERVISOR)
  solicitarCambioRuta(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SolicitarCambioRutaHttpDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.solicitarCambio.execute(
      id,
      {
        cambiarProporcion: dto.cambiarProporcion ?? false,
        cambiarCantidad: dto.cambiarCantidad ?? false,
        cambiarZonas: dto.cambiarZonas ?? false,
        ...(dto.proporcionSugerida !== undefined
          ? { proporcionSugerida: dto.proporcionSugerida }
          : {}),
        ...(dto.cantidadSugerida !== undefined
          ? { cantidadSugerida: dto.cantidadSugerida }
          : {}),
        ...(dto.zonasSugeridasIds !== undefined
          ? { zonasSugeridasIds: dto.zonasSugeridasIds }
          : {}),
        ...(dto.observaciones !== undefined
          ? { observaciones: dto.observaciones }
          : {}),
      },
      req.user.userId,
      req.user.rol,
    );
  }

  @Put(':id/asignar')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.ADMINISTRADOR)
  asignarRuta(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AsignarRutaHttpDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.asignar.execute(
      id,
      { idRepartidor: dto.idRepartidor, fecha: dto.fecha },
      req.user.userId,
    );
  }

  @Put(':id/validar')
  @Roles(RolEfectivo.SUPERVISOR)
  validarRuta(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ValidarRutaHttpDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.validar.execute(
      id,
      {
        fecha: dto.fecha,
        ...(dto.observaciones !== undefined
          ? { observaciones: dto.observaciones }
          : {}),
        aprobadoRechazado: dto.aprobadoRechazado,
      },
      req.user.userId,
      req.user.rol,
    );
  }

  @Put(':id/iniciar')
  @Roles(RolEfectivo.REPARTIDOR)
  iniciarRuta(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.iniciar.execute(id, req.user.userId);
  }

  @Put(':id/terminar')
  @Roles(RolEfectivo.REPARTIDOR)
  terminarRuta(@Param('id', ParseIntPipe) id: number, @Req() req: AuthenticatedRequest) {
    return this.terminar.execute(id, req.user.userId);
  }

  @Put(':id/paradas/:idParada/entrega')
  @Roles(RolEfectivo.REPARTIDOR)
  registrarEntrega(
    @Param('id', ParseIntPipe) id: number,
    @Param('idParada', ParseIntPipe) idParada: number,
    @Body() dto: RegistrarEntregaHttpDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.registrar.execute(
      id,
      idParada,
      {
        estado: dto.estado,
        ...(dto.fechaEntrega !== undefined
          ? { fechaEntrega: dto.fechaEntrega }
          : {}),
        ...(dto.observacion !== undefined
          ? { observacion: dto.observacion }
          : {}),
      },
      req.user.userId,
    );
  }
}
