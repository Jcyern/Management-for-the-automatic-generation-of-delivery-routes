import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  ValidateIf,
} from 'class-validator';
import {
  CRITERIOS_PLANIFICACION,
  ESTADOS_ENTREGA,
  ESTADOS_RUTA,
} from '../../../../domain/ruta.types.js';

const ifDefined = (_object: unknown, value: unknown) => value !== undefined;

export class CreateRutaHttpDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  pedidosIds: number[];

  @IsInt()
  @IsPositive()
  idLogistico: number;

  @IsInt()
  @IsPositive()
  @IsNotEmpty()
  idVehiculo: number;

  @IsDateString()
  @IsNotEmpty()
  fechaRealizacion: string;

  @IsOptional()
  @IsInt()
  @IsPositive()
  idCentro?: number;

  @IsOptional()
  @IsIn(CRITERIOS_PLANIFICACION)
  criterio?: 'distancia' | 'tiempo';

  @IsOptional()
  @IsInt()
  @IsPositive()
  idReporte?: number;
}

export class UpdateRutaHttpDto {
  @ValidateIf(ifDefined)
  @IsDateString()
  fechaRealizacion?: string;

  @ValidateIf(ifDefined)
  @IsIn(ESTADOS_RUTA)
  estado?: 'Pendiente' | 'En_Curso' | 'Terminada';

  @ValidateIf(ifDefined)
  @IsInt()
  @IsPositive()
  proporcionPedidosTipoEntrega?: number;

  @ValidateIf(ifDefined)
  @IsInt()
  @IsPositive()
  cantidadTotalPedidos?: number;

  @ValidateIf(ifDefined)
  @IsInt()
  @IsPositive()
  idReporte?: number;

  @ValidateIf(ifDefined)
  @IsArray()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  zonasIds?: number[];

  @ValidateIf(ifDefined)
  @IsArray()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  pedidosIds?: number[];
}

export class AsignarRutaHttpDto {
  @IsInt()
  @IsPositive()
  @IsNotEmpty()
  idRepartidor: number;

  @IsDateString()
  @IsNotEmpty()
  fecha: string;
}

export class ValidarRutaHttpDto {
  @IsDateString()
  @IsNotEmpty()
  fecha: string;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsBoolean()
  @IsNotEmpty()
  aprobadoRechazado: boolean;
}

export class IniciarRutaHttpDto {
  @IsInt()
  @IsPositive()
  @IsNotEmpty()
  idVehiculo: number;
}

export class RegistrarEntregaHttpDto {
  @IsIn(ESTADOS_ENTREGA)
  estado!: 'Entregado' | 'Fallido';

  @IsOptional()
  @IsDateString()
  fechaEntrega?: string;

  @IsOptional()
  @IsString()
  observacion?: string;
}
