import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';
import {
  ESTADOS_PEDIDO,
  PRIORIDADES_PEDIDO,
  TIPOS_ENTREGA_PEDIDO,
  type EstadoPedidoDominio,
  type PrioridadPedido,
  type TipoEntregaPedido,
} from '../../../../domain/Pedido.js';

/**
 * DTO HTTP para crear un pedido. Se mantiene la forma del antiguo
 * `CreateOrderDto`; la ruta pública sigue siendo `/order`.
 */
export class CreatePedidoHttpDto {
  @IsOptional()
  @IsIn(PRIORIDADES_PEDIDO)
  prioridad?: PrioridadPedido;

  @IsOptional()
  @IsIn(TIPOS_ENTREGA_PEDIDO)
  tipoEntrega?: TipoEntregaPedido;

  @IsString()
  @IsNotEmpty()
  destinatario: string;

  @IsString()
  @IsNotEmpty()
  direccion: string;

  @IsInt()
  @IsPositive()
  idCentro: number;

  @IsInt()
  @IsPositive()
  idCoordinador: number;

  @IsInt()
  @IsPositive()
  idZona: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  idParada?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  idRuta?: number;

  @IsOptional()
  @IsDateString()
  fechaPrevista?: string;

  @IsOptional()
  @IsDateString()
  fechaEntrega?: string;

  @IsOptional()
  @IsIn(ESTADOS_PEDIDO)
  estado?: EstadoPedidoDominio;
}

/** DTO HTTP para actualizar un pedido. Todos los campos son opcionales. */
export class UpdatePedidoHttpDto {
  @IsOptional()
  @IsIn(PRIORIDADES_PEDIDO)
  prioridad?: PrioridadPedido;

  @IsOptional()
  @IsIn(TIPOS_ENTREGA_PEDIDO)
  tipoEntrega?: TipoEntregaPedido;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  destinatario?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  direccion?: string;

  @IsOptional()
  @IsInt()
  @IsPositive()
  idCentro?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  idCoordinador?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  idZona?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  idParada?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  idRuta?: number;

  @IsOptional()
  @IsDateString()
  fechaPrevista?: string;

  @IsOptional()
  @IsDateString()
  fechaEntrega?: string;

  @IsOptional()
  @IsIn(ESTADOS_PEDIDO)
  estado?: EstadoPedidoDominio;
}

/** Filtro opcional por estado en `GET /order`. `null` devuelve todos. */
export class FilterPedidoHttpDto {
  @IsOptional()
  @IsIn(ESTADOS_PEDIDO)
  estado?: EstadoPedidoDominio | null;
}

// Alias HTTP de los tipos del dominio; el contrato público no depende de Prisma.
export type PrioridadHttp = PrioridadPedido;
export type TipoEntregaHttp = TipoEntregaPedido;
export type EstadoPedidoHttp = EstadoPedidoDominio;
