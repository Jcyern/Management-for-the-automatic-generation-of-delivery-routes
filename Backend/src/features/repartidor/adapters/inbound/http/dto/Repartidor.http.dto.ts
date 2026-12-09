import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Min,
} from 'class-validator';

export class CreateRepartidorHttpDto {
  @IsInt()
  @IsPositive()
  idUser!: number;

  @IsString()
  @IsNotEmpty()
  nombre!: string;

  @IsInt()
  @Min(18)
  edad!: number;

  @IsInt()
  @IsPositive()
  idFlota!: number;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  centrosIds?: number[];
}

export class UpdateRepartidorHttpDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  nombre?: string;

  @IsOptional()
  @IsInt()
  @Min(18)
  edad?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  idFlota?: number;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  centrosIds?: number[];
}
