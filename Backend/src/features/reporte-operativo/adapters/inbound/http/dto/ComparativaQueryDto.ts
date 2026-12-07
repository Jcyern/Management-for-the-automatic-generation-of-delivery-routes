import { Transform } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt } from 'class-validator';

/** Query parameters for the comparative routes report. */
export class ComparativaQueryDto {
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value
          .split(',')
          .map((item) => Number(item.trim()))
          .filter((item) => Number.isInteger(item))
      : value,
  )
  @IsArray()
  @ArrayMinSize(1)
  @IsInt({ each: true })
  centros!: number[];
}
