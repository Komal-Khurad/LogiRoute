import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument } from 'mongoose';
import { CITIES, DRIVER_STATUSES, type City, type DriverStatus } from '../common/domain.js';

@Schema({ _id: false })
export class GeoJsonPoint {
  @Prop({ type: String, enum: ['Point'], default: 'Point' })
  type!: 'Point';

  @Prop({ type: [Number], required: true })
  coordinates!: [number, number];
}

export const GeoJsonPointSchema = SchemaFactory.createForClass(GeoJsonPoint);

@Schema({ _id: false })
export class GeoJsonPolygon {
  @Prop({ type: String, enum: ['Polygon'], default: 'Polygon' })
  type!: 'Polygon';

  @Prop({ type: [[[Number]]], required: true })
  coordinates!: number[][][];
}

export const GeoJsonPolygonSchema = SchemaFactory.createForClass(GeoJsonPolygon);

@Schema({ timestamps: true })
export class Driver {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ trim: true })
  avatarUrl?: string;

  @Prop({ required: true, unique: true, trim: true })
  vehicleNumber!: string;

  @Prop({ required: true, enum: ['BIKE', 'VAN', 'TRUCK'], type: String })
  vehicleType!: 'BIKE' | 'VAN' | 'TRUCK';

  @Prop({ required: true, enum: CITIES, type: String })
  city!: City;

  @Prop({ required: true, enum: DRIVER_STATUSES, type: String, default: 'IDLE' })
  status!: DriverStatus;

  @Prop({ required: true, min: 0 })
  fuelEfficiencyKmpl!: number;

  @Prop({ required: true, min: 0, max: 100 })
  fuelRemainingPct!: number;

  @Prop({ required: true, trim: true })
  territoryName!: string;

  @Prop({ required: true, enum: ['#10B981', '#F97316', '#F59E0B'] })
  territoryColor!: string;

  @Prop({ type: GeoJsonPointSchema, required: true })
  currentLocation!: GeoJsonPoint;

  @Prop({ type: GeoJsonPolygonSchema, required: true })
  territoryPolygon!: GeoJsonPolygon;

  @Prop({ default: 0, min: 0 })
  nextStopSequence!: number;
}

export type DriverDocument = HydratedDocument<Driver>;
export const DriverSchema = SchemaFactory.createForClass(Driver);
DriverSchema.index({ currentLocation: '2dsphere' });
DriverSchema.index({ territoryPolygon: '2dsphere' });
