import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
} from "class-validator";

export class CrearReprogramacionHttpDto{
    @IsInt()
    @IsPositive()
    @IsNotEmpty()
    idParada!: number;
}

export class ResolverReprogramacionHttpDto{
    @IsBoolean()
    @IsNotEmpty()
    resultado!: boolean;

    @IsOptional()
    @IsDateString()
    fechaReprogramada?: string;
}
