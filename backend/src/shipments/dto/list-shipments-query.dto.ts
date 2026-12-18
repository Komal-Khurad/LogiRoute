import { IsEnum, IsOptional } from 'class-validator';
import { CITIES, type City } from '../../common/domain.js';

export class ListShipmentsQueryDto {
  @IsOptional()
  @IsEnum(CITIES)
  city?: City;
}
