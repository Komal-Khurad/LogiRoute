import { Type } from 'class-transformer';
import {
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { CITIES, SHIPMENT_PRIORITIES, type City, type ShipmentPriority } from '../../common/domain.js';

export class ShipmentLocationDto {
  @Type(() => Number)
  @IsNumber()
  @IsLongitude()
  lng!: number;

  @Type(() => Number)
  @IsNumber()
  @IsLatitude()
  lat!: number;
}

export class CreateShipmentDto {
  @IsString()
  @Length(2, 80)
  customerName!: string;

  @IsOptional()
  @IsString()
  @Length(7, 24)
  customerPhone?: string;

  @IsEnum(CITIES)
  city!: City;

  @IsString()
  @Length(2, 80)
  zone!: string;

  @IsString()
  @Length(4, 240)
  address!: string;

  @IsOptional()
  @IsString()
  @Length(4, 240)
  pickupAddress?: string;

  @IsEnum(SHIPMENT_PRIORITIES)
  priority!: ShipmentPriority;

  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  @Max(100)
  weightKg!: number;

  @ValidateNested()
  @Type(() => ShipmentLocationDto)
  location!: ShipmentLocationDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ShipmentLocationDto)
  pickupLocation?: ShipmentLocationDto;
}
