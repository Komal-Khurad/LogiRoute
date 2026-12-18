import { IsString, Length, Matches } from 'class-validator';

export class DeliverShipmentDto {
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  otp!: string;
}
