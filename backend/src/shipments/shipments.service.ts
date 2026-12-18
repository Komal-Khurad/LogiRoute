import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomInt, timingSafeEqual } from 'node:crypto';
import { Types, type Model } from 'mongoose';
import type { City } from '../common/domain.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { Driver } from '../drivers/driver.schema.js';
import { TelemetryGateway } from '../telemetry/telemetry.gateway.js';
import { CreateShipmentDto } from './dto/create-shipment.dto.js';
import { Shipment } from './shipment.schema.js';

const CITY_CENTERS: Record<City, [number, number]> = {
  Pune: [73.7389, 18.5913],
  Mumbai: [72.855, 19.103],
  Bengaluru: [77.6412, 12.9716],
  Hyderabad: [78.386, 17.4399],
};

function estimateDistanceKm(city: City, lng: number, lat: number): number {
  const [centerLng, centerLat] = CITY_CENTERS[city];
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(lat - centerLat);
  const longitudeDelta = toRadians(lng - centerLng);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(centerLat)) *
      Math.cos(toRadians(lat)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return Math.max(2, Math.round(6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine)) * 1.8 * 10) / 10);
}

function matchesOtp(input: string, stored: string): boolean {
  const supplied = Buffer.from(input);
  const expected = Buffer.from(stored);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

@Injectable()
export class ShipmentsService {
  constructor(
    @InjectModel(Shipment.name) private readonly shipmentModel: Model<Shipment>,
    @InjectModel(Driver.name) private readonly driverModel: Model<Driver>,
    private readonly telemetry: TelemetryGateway,
  ) {}

  list(city: City | undefined, actor: AuthenticatedUser): Promise<Shipment[]> {
    const filter: Record<string, unknown> = {
      ...(city ? { city } : {}),
      status: { $ne: 'DELIVERED' },
    };
    if (actor.role === 'CUSTOMER') filter.customerId = new Types.ObjectId(actor.userId);
    if (actor.role === 'DRIVER' && actor.driverProfileId) {
      filter.assignedDriverId = new Types.ObjectId(actor.driverProfileId);
    }
    return this.shipmentModel
      .find(filter)
      .sort({ createdAt: -1 })
      .exec();
  }

  async create(input: CreateShipmentDto, actor: AuthenticatedUser): Promise<Shipment> {
    const now = new Date();
    const orderCode = `LR-${now.getTime().toString(36).toUpperCase()}-${randomInt(100, 1000)}`;
    const shipment = await new this.shipmentModel({
      orderCode,
      customerName: input.customerName,
      customerId: new Types.ObjectId(actor.userId),
      ...(input.customerPhone ? { customerPhone: input.customerPhone } : {}),
      city: input.city,
      zone: input.zone,
      address: input.address,
      ...(input.pickupAddress ? { pickupAddress: input.pickupAddress } : {}),
      ...(input.pickupLocation
        ? {
            pickupLocation: {
              type: 'Point',
              coordinates: [input.pickupLocation.lng, input.pickupLocation.lat],
            },
          }
        : {}),
      priority: input.priority,
      weightKg: input.weightKg,
      status: 'UNASSIGNED',
      eta: new Date(now.getTime() + 45 * 60_000),
      deliveryOtp: String(randomInt(100_000, 1_000_000)),
      location: { type: 'Point', coordinates: [input.location.lng, input.location.lat] },
      estimatedDistanceKm: estimateDistanceKm(input.city, input.location.lng, input.location.lat),
    }).save();
    return shipment;
  }

  async assign(id: Types.ObjectId, driverId: string): Promise<Shipment> {
    const shipment = await this.shipmentModel.findById(id).exec();
    if (!shipment) throw new NotFoundException('Shipment was not found.');
    if (shipment.status !== 'UNASSIGNED') {
      throw new ConflictException('Only unassigned shipments can be assigned.');
    }

    const driverObjectId = new Types.ObjectId(driverId);
    const point = {
      type: 'Point',
      coordinates: shipment.location.coordinates,
    };
    const driver = await this.driverModel.findOne({
      _id: driverObjectId,
      city: shipment.city,
      status: { $ne: 'OFFLINE' },
      territoryPolygon: { $geoIntersects: { $geometry: point } },
    }).exec();
    if (!driver) {
      throw new BadRequestException('The selected driver is not available in this shipment territory.');
    }

    const sequencedDriver = await this.driverModel.findOneAndUpdate(
      {
        _id: driverObjectId,
        city: shipment.city,
        status: { $ne: 'OFFLINE' },
        territoryPolygon: { $geoIntersects: { $geometry: point } },
      },
      { $inc: { nextStopSequence: 1 } },
      { new: true },
    ).exec();
    if (!sequencedDriver) {
      throw new ConflictException('The selected driver became unavailable during assignment.');
    }

    const assigned = await this.shipmentModel.findOneAndUpdate(
      { _id: id, status: 'UNASSIGNED' },
      {
        $set: {
          assignedDriverId: driverObjectId,
          sequence: sequencedDriver.nextStopSequence,
          status: 'PENDING',
          eta: new Date(Date.now() + 35 * 60_000),
        },
      },
      { new: true, runValidators: true },
    ).exec();
    if (!assigned) {
      throw new ConflictException('The shipment was assigned by another request.');
    }

    this.telemetry.emitShipmentStatusUpdated({
      shipmentId: assigned._id.toString(),
      orderCode: assigned.orderCode,
      status: assigned.status,
      driverId: driverObjectId.toString(),
      sequence: assigned.sequence,
      updatedAt: new Date().toISOString(),
    });
    return assigned;
  }

  async deliver(id: Types.ObjectId, otp: string, actor: AuthenticatedUser): Promise<Shipment> {
    const shipment = await this.shipmentModel.findById(id).select('+deliveryOtp').exec();
    if (!shipment) throw new NotFoundException('Shipment was not found.');
    if (shipment.status === 'DELIVERED') {
      throw new ConflictException('This shipment has already been delivered.');
    }
    if (!shipment.assignedDriverId) {
      throw new BadRequestException('Assign the shipment before marking it delivered.');
    }
    if (
      actor.role === 'DRIVER' &&
      actor.driverProfileId !== shipment.assignedDriverId.toString()
    ) {
      throw new ForbiddenException('Drivers can only complete shipments assigned to their profile.');
    }
    if (!matchesOtp(otp, shipment.deliveryOtp)) {
      throw new BadRequestException('The delivery OTP is incorrect.');
    }

    const deliveredAt = new Date();
    const updated = await this.shipmentModel.findOneAndUpdate(
      { _id: id, status: { $ne: 'DELIVERED' } },
      { $set: { status: 'DELIVERED', deliveredAt } },
      { new: true, runValidators: true },
    ).exec();
    if (!updated) throw new ConflictException('The shipment status changed during delivery.');

    this.telemetry.emitShipmentStatusUpdated({
      shipmentId: updated._id.toString(),
      orderCode: updated.orderCode,
      status: updated.status,
      driverId: updated.assignedDriverId?.toString(),
      sequence: updated.sequence,
      updatedAt: deliveredAt.toISOString(),
    });
    return updated;
  }
}
