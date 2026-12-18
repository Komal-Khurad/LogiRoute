import { IsEnum, IsOptional } from 'class-validator';
import { CITIES, type City } from '../../common/domain.js';

export class ListDriversQueryDto {
  @IsOptional()
  @IsEnum(CITIES)
  city?: City;
}
