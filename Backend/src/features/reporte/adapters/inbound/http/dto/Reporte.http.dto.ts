import { IsBoolean, IsInt, IsNotEmpty, IsString } from 'class-validator';

export class CrearReporteHttpDto {
  @IsInt() @IsNotEmpty()
  idRuta!: number;

  @IsBoolean() @IsNotEmpty()
  entregado!: boolean;

  @IsBoolean() @IsNotEmpty()
  enTiempo!: boolean;

  @IsString() @IsNotEmpty()
  descripcion!: string;
}