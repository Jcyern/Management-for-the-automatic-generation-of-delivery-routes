import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class CreateFlotaHttpDto {
  @IsString()
  @IsNotEmpty()
  nombre!: string;
}

export class UpdateFlotaHttpDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  nombre?: string;
}