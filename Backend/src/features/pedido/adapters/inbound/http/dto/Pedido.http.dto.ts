import { Type } from 'class-transformer';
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
 * HTTP DTO for creating an order. The public route remains `/order` for
 * compatibility with the existing contract.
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
}

/** HTTP DTO for updating an order. Every field is optional. */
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

/**
 * Filters for `GET /order`. `idZona` is the canonical name; `zona` is
 * accepted as an alias for clients that use the resource name.
 */
export class FilterPedidoHttpDto {
  @IsOptional()
  @IsIn(ESTADOS_PEDIDO)
  estado?: EstadoPedidoDominio;

  @IsOptional()
  @IsIn(TIPOS_ENTREGA_PEDIDO)
  tipoEntrega?: TipoEntregaPedido;

  @IsOptional()
  @IsIn(PRIORIDADES_PEDIDO)
  prioridad?: PrioridadPedido;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  idZona?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  zona?: number;
}

// Alias HTTP de los tipos del dominio; el contrato público no depende de Prisma.
export type PrioridadHttp = PrioridadPedido;
export type TipoEntregaHttp = TipoEntregaPedido;
export type EstadoPedidoHttp = EstadoPedidoDominio;
