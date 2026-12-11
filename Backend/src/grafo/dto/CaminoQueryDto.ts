import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional } from 'class-validator';
import { CRITERIOS, type Criterio } from './camino.dto.js';

/** Query string accepted by the shortest-path graph endpoint. */
export class CaminoQueryDto {
  @Type(() => Number)
  @IsInt()
  destinoId: number;

  @IsOptional()
  @IsIn(CRITERIOS)
  criterio: Criterio = 'distancia';
}

/** Query string accepted by the alternative-routes graph endpoint. */
export class RutasAlternativasQueryDto extends CaminoQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limite: number = 3;
}
