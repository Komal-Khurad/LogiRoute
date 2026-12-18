import { IsEnum } from 'class-validator';
import { CITIES, type City } from '../../common/domain.js';

export class AnalyticsQueryDto {
  @IsEnum(CITIES)
  city!: City;
}
