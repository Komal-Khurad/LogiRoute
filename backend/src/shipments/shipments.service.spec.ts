import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ShipmentsService } from './shipments.service.js';
import { getModelToken } from '@nestjs/mongoose';
import { Shipment } from './shipment.schema.js';
import { Driver } from '../drivers/driver.schema.js';
import { TelemetryGateway } from '../telemetry/telemetry.gateway.js';
import { Types } from 'mongoose';

describe('ShipmentsService', () => {
  let service: ShipmentsService;
  let shipmentModel: any;
  let driverModel: any;
  let telemetryGateway: { emitShipmentStatusUpdated: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    shipmentModel = {
      findById: vi.fn(),
      findOneAndUpdate: vi.fn(),
      find: vi.fn(),
    };
    driverModel = {
      findOne: vi.fn(),
      findOneAndUpdate: vi.fn(),
    };
    telemetryGateway = {
      emitShipmentStatusUpdated: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ShipmentsService,
        { provide: getModelToken(Shipment.name), useValue: shipmentModel },
        { provide: getModelToken(Driver.name), useValue: driverModel },
        { provide: TelemetryGateway, useValue: telemetryGateway },
      ],
    }).compile();

    service = module.get<ShipmentsService>(ShipmentsService);
  });

  describe('assign', () => {
    it('should successfully assign shipment when driver territory intersects shipment location', async () => {
      const shipmentId = new Types.ObjectId();
      const driverId = new Types.ObjectId();

      const mockShipment = {
        _id: shipmentId,
        orderCode: 'LR-TEST-1',
        city: 'Pune',
        status: 'UNASSIGNED',
        location: { type: 'Point', coordinates: [73.75, 18.56] },
      };

      const mockDriver = {
        _id: driverId,
        city: 'Pune',
        status: 'ACTIVE',
        nextStopSequence: 1,
      };

      const updatedShipment = {
        ...mockShipment,
        status: 'PENDING',
        assignedDriverId: driverId,
        sequence: 2,
      };

      shipmentModel.findById.mockReturnValue({
        exec: vi.fn().mockResolvedValue(mockShipment),
      });

      driverModel.findOne.mockReturnValue({
        exec: vi.fn().mockResolvedValue(mockDriver),
      });

      driverModel.findOneAndUpdate.mockReturnValue({
        exec: vi.fn().mockResolvedValue({ ...mockDriver, nextStopSequence: 2 }),
      });

      shipmentModel.findOneAndUpdate.mockReturnValue({
        exec: vi.fn().mockResolvedValue(updatedShipment),
      });

      const result = await service.assign(shipmentId, driverId.toString());

      expect(driverModel.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          _id: expect.any(Types.ObjectId),
          city: 'Pune',
          territoryPolygon: { $geoIntersects: { $geometry: { type: 'Point', coordinates: [73.75, 18.56] } } },
        }),
      );
      expect(result.status).toEqual('PENDING');
      expect(telemetryGateway.emitShipmentStatusUpdated).toHaveBeenCalled();
    });

    it('should throw BadRequestException when driver territory does not intersect shipment location', async () => {
      const shipmentId = new Types.ObjectId();
      const driverId = new Types.ObjectId();

      const mockShipment = {
        _id: shipmentId,
        orderCode: 'LR-TEST-2',
        city: 'Pune',
        status: 'UNASSIGNED',
        location: { type: 'Point', coordinates: [73.85, 18.52] },
      };

      shipmentModel.findById.mockReturnValue({
        exec: vi.fn().mockResolvedValue(mockShipment),
      });

      driverModel.findOne.mockReturnValue({
        exec: vi.fn().mockResolvedValue(null),
      });

      await expect(service.assign(shipmentId, driverId.toString())).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('deliver', () => {
    it('should successfully deliver shipment with valid OTP', async () => {
      const shipmentId = new Types.ObjectId();
      const driverId = new Types.ObjectId();

      const mockShipment = {
        _id: shipmentId,
        orderCode: 'LR-TEST-3',
        status: 'PENDING',
        assignedDriverId: driverId,
        deliveryOtp: '123456',
      };

      const updatedShipment = {
        ...mockShipment,
        status: 'DELIVERED',
        deliveredAt: new Date(),
      };

      shipmentModel.findById.mockReturnValue({
        select: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue(mockShipment),
        }),
      });

      shipmentModel.findOneAndUpdate.mockReturnValue({
        exec: vi.fn().mockResolvedValue(updatedShipment),
      });

      const actor = {
        userId: new Types.ObjectId().toString(),
        email: 'driver@logiroute.com',
        role: 'DRIVER' as const,
        driverProfileId: driverId.toString(),
      };

      const result = await service.deliver(shipmentId, '123456', actor);

      expect(result.status).toEqual('DELIVERED');
      expect(telemetryGateway.emitShipmentStatusUpdated).toHaveBeenCalled();
    });

    it('should throw BadRequestException with incorrect OTP', async () => {
      const shipmentId = new Types.ObjectId();
      const driverId = new Types.ObjectId();

      const mockShipment = {
        _id: shipmentId,
        orderCode: 'LR-TEST-4',
        status: 'PENDING',
        assignedDriverId: driverId,
        deliveryOtp: '123456',
      };

      shipmentModel.findById.mockReturnValue({
        select: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue(mockShipment),
        }),
      });

      const actor = {
        userId: new Types.ObjectId().toString(),
        email: 'driver@logiroute.com',
        role: 'DRIVER' as const,
        driverProfileId: driverId.toString(),
      };

      await expect(service.deliver(shipmentId, '999999', actor)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
