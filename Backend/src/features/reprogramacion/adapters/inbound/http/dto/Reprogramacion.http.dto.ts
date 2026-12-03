import { IsBoolean, IsInt, IsNotEmpty, IsPositive } from "class-validator";

export class CrearReprogramacionHttpDto{
    @IsInt()
    @IsPositive()
    @IsNotEmpty()
    idCoordinador!: number;

    @IsInt()
    @IsPositive()
    @IsNotEmpty()
    idPedido!: number;
}

export class ResolverReprogramacionHttpDto{
    @IsBoolean()
    @IsNotEmpty()
    resultado!: boolean;
}