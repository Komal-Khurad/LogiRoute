import { Type } from 'class-transformer';
import { IsLatitude, IsLongitude, IsNumber } from 'class-validator';

export class UpdateDriverLocationDto {
  @Type(() => Number)
  @IsNumber()
  @IsLongitude()
  lng!: number;

  @Type(() => Number)
  @IsNumber()
  @IsLatitude()
  lat!: number;
}
