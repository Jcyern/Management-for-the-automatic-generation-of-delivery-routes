import {
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { RolEfectivo } from '../../../../domain/RolEfectivo.js';

export class LoginDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @IsNotEmpty()
  nombre: string;

  @IsEnum(RolEfectivo)
  rol: RolEfectivo;

  @ValidateIf((o: RegisterDto) => o.rol === RolEfectivo.REPARTIDOR)
  @IsInt()
  @IsPositive()
  edad?: number;

  @ValidateIf((o: RegisterDto) => o.rol === RolEfectivo.REPARTIDOR)
  @IsInt()
  @IsPositive()
  idFlota?: number;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  centrosIds?: number[];

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  centrosCrearIds?: number[];

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  centrosValidarIds?: number[];
}
