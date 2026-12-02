import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { Roles } from '../../../../auth/adapters/inbound/http/RolesDecorator.js';
import { RolEfectivo } from '../../../../auth/domain/RolEfectivo.js';
import type { ContextoPedido } from '../../../application/dto/PedidoDtos.js';
import {
  CENTRO_PEDIDO_PORT,
  type CentroPedidoPort,
} from '../../../application/ports/CentroPedidoPort.js';
import { CrearPedidoUseCase } from '../../../application/use-cases/CrearPedidoUseCase.js';
import { ListarPedidosUseCase } from '../../../application/use-cases/ListarPedidosUseCase.js';
import { ObtenerPedidoUseCase } from '../../../application/use-cases/ObtenerPedidoUseCase.js';
import { ActualizarPedidoUseCase } from '../../../application/use-cases/ActualizarPedidoUseCase.js';
import { EliminarPedidoUseCase } from '../../../application/use-cases/EliminarPedidoUseCase.js';
import {
  CreatePedidoHttpDto,
  FilterPedidoHttpDto,
  UpdatePedidoHttpDto,
} from './dto/Pedido.http.dto.js';

interface PeticionAutenticada {
  user: { userId: number; rol: RolEfectivo };
}

/**
 * HTTP adapter for the Pedido context.
 * The public route remains `/order` for compatibility with the existing
 * contract; internally the feature already uses the Pedido name.
 */
@Controller('order')
export class PedidoController {
  constructor(
    private readonly crear: CrearPedidoUseCase,
    private readonly listar: ListarPedidosUseCase,
    private readonly obtener: ObtenerPedidoUseCase,
    private readonly actualizar: ActualizarPedidoUseCase,
    private readonly eliminar: EliminarPedidoUseCase,
    @Inject(CENTRO_PEDIDO_PORT)
    private readonly centros: CentroPedidoPort,
  ) {}

  @Post()
  @Roles(RolEfectivo.LOGISTICO)
  create(
    @Body() dto: CreatePedidoHttpDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.crear.execute(
      {
        ...(dto.prioridad !== undefined ? { prioridad: dto.prioridad } : {}),
        ...(dto.tipoEntrega !== undefined
          ? { tipoEntrega: dto.tipoEntrega }
          : {}),
        destinatario: dto.destinatario,
        direccion: dto.direccion,
        idCentro: dto.idCentro,
        idZona: dto.idZona,
        ...(dto.idParada !== undefined ? { idParada: dto.idParada } : {}),
        ...(dto.idRuta !== undefined ? { idRuta: dto.idRuta } : {}),
        ...(dto.fechaPrevista !== undefined
          ? { fechaPrevista: new Date(dto.fechaPrevista) }
          : {}),
      },
      this.contexto(req),
    );
  }

  @Get()
  @Roles(
    RolEfectivo.LOGISTICO,
    RolEfectivo.SUPERVISOR,
    RolEfectivo.ADMINISTRADOR,
  )
  findAll(
    @Query() filtro: FilterPedidoHttpDto,
    @Req() req: PeticionAutenticada,
  ) {
    const idZona = filtro.idZona ?? filtro.zona;

    return this.listar.execute(
      {
        ...(filtro.estado !== undefined ? { estado: filtro.estado } : {}),
        ...(filtro.tipoEntrega !== undefined
          ? { tipoEntrega: filtro.tipoEntrega }
          : {}),
        ...(filtro.prioridad !== undefined
          ? { prioridad: filtro.prioridad }
          : {}),
        ...(idZona !== undefined ? { idZona } : {}),
      },
      this.contexto(req),
    );
  }

  @Get('centros')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.ADMINISTRADOR)
  findCentros(@Req() req: PeticionAutenticada) {
    return this.centros.listarCentrosParaPedidos(
      req.user.userId,
      req.user.rol === RolEfectivo.ADMINISTRADOR,
    );
  }

  @Get(':id')
  @Roles(
    RolEfectivo.LOGISTICO,
    RolEfectivo.SUPERVISOR,
    RolEfectivo.ADMINISTRADOR,
  )
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: PeticionAutenticada,
  ) {
    return this.obtener.execute(id, this.contexto(req));
  }

  @Put(':id')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.ADMINISTRADOR)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePedidoHttpDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.actualizar.execute(
      id,
      {
        ...(dto.prioridad !== undefined
          ? { prioridad: dto.prioridad }
          : {}),
        ...(dto.tipoEntrega !== undefined
          ? { tipoEntrega: dto.tipoEntrega }
          : {}),
        ...(dto.destinatario !== undefined
          ? { destinatario: dto.destinatario }
          : {}),
        ...(dto.direccion !== undefined ? { direccion: dto.direccion } : {}),
        ...(dto.idCentro !== undefined ? { idCentro: dto.idCentro } : {}),
        ...(dto.idZona !== undefined ? { idZona: dto.idZona } : {}),
        ...(dto.idParada !== undefined ? { idParada: dto.idParada } : {}),
        ...(dto.idRuta !== undefined ? { idRuta: dto.idRuta } : {}),
        ...(dto.fechaPrevista !== undefined
          ? { fechaPrevista: new Date(dto.fechaPrevista) }
          : {}),
        ...(dto.estado !== undefined ? { estado: dto.estado } : {}),
      },
      this.contexto(req),
    );
  }

  @Delete(':id')
  @Roles(RolEfectivo.LOGISTICO, RolEfectivo.ADMINISTRADOR)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: PeticionAutenticada,
  ) {
    return this.eliminar.execute(id, this.contexto(req));
  }

  private contexto(req: PeticionAutenticada): ContextoPedido {
    const rol =
      req.user.rol === RolEfectivo.ADMINISTRADOR
        ? 'administrador'
        : req.user.rol === RolEfectivo.SUPERVISOR
          ? 'supervisor'
          : 'logistico';

    return {
      idCoordinador: req.user.userId,
      esAdmin: req.user.rol === RolEfectivo.ADMINISTRADOR,
      rol,
    };
  }
}
