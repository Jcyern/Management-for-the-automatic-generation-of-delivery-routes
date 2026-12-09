import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsOptional } from 'class-validator';
import type { PrioridadPedido } from '../../../../../pedido/domain/Pedido.js';

/** Query parameters accepted by every operational report endpoint. */
export class ReporteQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  idCentro?: number;

  @IsOptional()
  @IsDateString()
  fechaDesde?: string;

  @IsOptional()
  @IsDateString()
  fechaHasta?: string;

  @IsOptional()
  @IsEnum(['baja', 'media', 'urgente'])
  prioridad?: PrioridadPedido;
}
