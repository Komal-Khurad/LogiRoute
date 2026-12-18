import { IsMongoId } from 'class-validator';

export class AssignShipmentDto {
  @IsMongoId()
  driverId!: string;
}
