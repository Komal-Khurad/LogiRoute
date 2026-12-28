import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsService } from './analytics.service.js';
import { getModelToken } from '@nestjs/mongoose';
import { Driver } from '../drivers/driver.schema.js';
import { Shipment } from '../shipments/shipment.schema.js';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let driverModel: any;
  let shipmentModel: any;

  beforeEach(async () => {
    driverModel = {
      aggregate: vi.fn(),
    };
    shipmentModel = {
      aggregate: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        { provide: getModelToken(Driver.name), useValue: driverModel },
        { provide: getModelToken(Shipment.name), useValue: shipmentModel },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('summary', () => {
    it('should invoke aggregate on both models with city match filter and map metrics cleanly', async () => {
      driverModel.aggregate.mockReturnValue({
        exec: vi.fn().mockResolvedValue([
          {
            status: [
              { _id: 'ACTIVE', count: 3 },
              { _id: 'IDLE', count: 2 },
            ],
            fuelEfficiency: [{ avgFuelEfficiencyKmpl: 12.5 }],
          },
        ]),
      });

      shipmentModel.aggregate.mockReturnValue({
        exec: vi.fn().mockResolvedValue([
          {
            fulfillment: [
              {
                totalShipments: 10,
                deliveredCount: 8,
                onTimeSlaPct: 87.5,
                totalWeightDeliveredKg: 45.2,
              },
            ],
            dailyFuel: [
              {
                date: '2026-03-30',
                optimizedFuelL: 5.2,
                unoptimizedFuelL: 7.1,
              },
            ],
          },
        ]),
      });

      const summary = await service.summary('Pune');

      expect(driverModel.aggregate).toHaveBeenCalledWith(
        expect.arrayContaining([{ $match: { city: 'Pune' } }]),
      );
      expect(shipmentModel.aggregate).toHaveBeenCalledWith(
        expect.arrayContaining([{ $match: { city: 'Pune' } }]),
      );

      expect(summary).toEqual({
        city: 'Pune',
        fleet: {
          statusBreakdown: {
            ACTIVE: 3,
            IDLE: 2,
            OFFLINE: 0,
          },
          avgFuelEfficiencyKmpl: 12.5,
        },
        shipments: {
          totalShipments: 10,
          deliveredCount: 8,
          onTimeSlaPct: 87.5,
          totalWeightDeliveredKg: 45.2,
        },
        dailyFuelSeries: [
          {
            date: '2026-03-30',
            optimizedFuelL: 5.2,
            unoptimizedFuelL: 7.1,
          },
        ],
      });
    });
  });
});
