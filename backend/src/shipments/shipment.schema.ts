import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, type HydratedDocument, type Types } from 'mongoose';
import {
  CITIES,
  SHIPMENT_PRIORITIES,
  SHIPMENT_STATUSES,
  type City,
  type ShipmentPriority,
  type ShipmentStatus,
} from '../common/domain.js';
import { GeoJsonPointSchema, type GeoJsonPoint } from '../drivers/driver.schema.js';

@Schema({ timestamps: true })
export class Shipment {
  @Prop({ required: true, unique: true, trim: true })
  orderCode!: string;

  @Prop({ required: true, trim: true })
  customerName!: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  customerId!: Types.ObjectId;

  @Prop({ trim: true })
  customerPhone?: string;

  @Prop({ trim: true })
  pickupAddress?: string;

  @Prop({ type: GeoJsonPointSchema })
  pickupLocation?: GeoJsonPoint;

  @Prop({ required: true, enum: CITIES, type: String })
  city!: City;

  @Prop({ required: true, trim: true })
  zone!: string;

  @Prop({ required: true, trim: true })
  address!: string;

  @Prop({ required: true, enum: SHIPMENT_PRIORITIES, type: String })
  priority!: ShipmentPriority;

  @Prop({ required: true, min: 0.1 })
  weightKg!: number;

  @Prop({ required: true, enum: SHIPMENT_STATUSES, type: String, default: 'UNASSIGNED' })
  status!: ShipmentStatus;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Driver' })
  assignedDriverId?: Types.ObjectId;

  @Prop({ min: 1 })
  sequence?: number;

  @Prop({ type: Date })
  eta?: Date;

  @Prop({ required: true, select: false })
  deliveryOtp!: string;

  @Prop({ type: GeoJsonPointSchema, required: true })
  location!: GeoJsonPoint;

  @Prop({ type: Date })
  deliveredAt?: Date;

  @Prop({ min: 0, default: 12 })
  estimatedDistanceKm!: number;
}

export type ShipmentDocument = HydratedDocument<Shipment>;
export const ShipmentSchema = SchemaFactory.createForClass(Shipment);
ShipmentSchema.index({ location: '2dsphere' });
ShipmentSchema.index({ city: 1, status: 1, createdAt: -1 });
ShipmentSchema.index({ assignedDriverId: 1, sequence: 1 });
