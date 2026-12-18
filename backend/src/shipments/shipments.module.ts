import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { Driver, DriverSchema } from '../drivers/driver.schema.js';
import { TelemetryModule } from '../telemetry/telemetry.module.js';
import { Shipment, ShipmentSchema } from './shipment.schema.js';
import { ShipmentsController } from './shipments.controller.js';
import { ShipmentsService } from './shipments.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Shipment.name, schema: ShipmentSchema },
      { name: Driver.name, schema: DriverSchema },
    ]),
    AuthModule,
    TelemetryModule,
  ],
  controllers: [ShipmentsController],
  providers: [ShipmentsService],
  exports: [ShipmentsService, MongooseModule],
})
export class ShipmentsModule {}
