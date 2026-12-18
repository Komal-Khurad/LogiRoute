import { Type } from 'class-transformer';
import { IsEnum, IsLatitude, IsLongitude, IsNumber } from 'class-validator';
import { CITIES, type City } from '../../common/domain.js';

export class EligibleDriversQueryDto {
  @IsEnum(CITIES)
  city!: City;

  @Type(() => Number)
  @IsNumber()
  @IsLongitude()
  lng!: number;

  @Type(() => Number)
  @IsNumber()
  @IsLatitude()
  lat!: number;
}
