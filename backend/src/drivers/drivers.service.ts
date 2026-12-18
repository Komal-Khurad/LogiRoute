import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import type { City } from '../common/domain.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { TelemetryGateway } from '../telemetry/telemetry.gateway.js';
import { Driver } from './driver.schema.js';

@Injectable()
export class DriversService {
  constructor(
    @InjectModel(Driver.name) private readonly driverModel: Model<Driver>,
    private readonly telemetry: TelemetryGateway,
  ) {}

  list(city?: City): Promise<Driver[]> {
    return this.driverModel.find(city ? { city } : {}).sort({ city: 1, name: 1 }).exec();
  }

  eligible(city: City, lng: number, lat: number): Promise<Driver[]> {
    const point = { type: 'Point', coordinates: [lng, lat] };
    return this.driverModel
      .find({
        city,
        territoryPolygon: { $geoIntersects: { $geometry: point } },
      })
      .sort({ name: 1 })
      .exec();
  }

  async updateLocation(
    id: Types.ObjectId,
    lng: number,
    lat: number,
    actor: AuthenticatedUser,
  ): Promise<Driver> {
    if (actor.role === 'DRIVER' && actor.driverProfileId !== id.toString()) {
      throw new ForbiddenException('Drivers can only update their own location.');
    }
    const driver = await this.driverModel
      .findByIdAndUpdate(
        id,
        { $set: { currentLocation: { type: 'Point', coordinates: [lng, lat] } } },
        { new: true, runValidators: true },
      )
      .exec();
    if (!driver) throw new NotFoundException('Driver was not found.');

    this.telemetry.emitDriverLocationUpdated({
      driverId: driver._id.toString(),
      city: driver.city,
      coordinates: [lng, lat],
      updatedAt: new Date().toISOString(),
    });
    return driver;
  }
}
