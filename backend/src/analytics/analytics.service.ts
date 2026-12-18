import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { Driver } from '../drivers/driver.schema.js';
import { Shipment } from '../shipments/shipment.schema.js';
import type { City, DriverStatus } from '../common/domain.js';

interface StatusCount {
  _id: DriverStatus;
  count: number;
}

interface FuelEfficiencyResult {
  avgFuelEfficiencyKmpl: number | null;
}

interface FulfillmentMetrics {
  totalShipments: number;
  deliveredCount: number;
  onTimeCount: number;
  totalWeightDeliveredKg: number;
  onTimeSlaPct: number;
}

interface DailyFuelPoint {
  date: string;
  optimizedFuelL: number;
  unoptimizedFuelL: number;
}

interface ShipmentFacetResult {
  fulfillment: FulfillmentMetrics[];
  dailyFuel: DailyFuelPoint[];
}

export interface AnalyticsSummary {
  city: City;
  fleet: {
    statusBreakdown: Record<DriverStatus, number>;
    avgFuelEfficiencyKmpl: number;
  };
  shipments: {
    totalShipments: number;
    deliveredCount: number;
    onTimeSlaPct: number;
    totalWeightDeliveredKg: number;
  };
  dailyFuelSeries: DailyFuelPoint[];
}

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(Driver.name) private readonly driverModel: Model<Driver>,
    @InjectModel(Shipment.name) private readonly shipmentModel: Model<Shipment>,
  ) {}

  async summary(city: City): Promise<AnalyticsSummary> {
    const [driverFacets, shipmentFacets] = await Promise.all([
      this.driverModel.aggregate<{
        status: StatusCount[];
        fuelEfficiency: FuelEfficiencyResult[];
      }>([
        { $match: { city } },
        {
          $facet: {
            status: [
              { $group: { _id: '$status', count: { $sum: 1 } } },
              { $project: { _id: 1, count: 1 } },
            ],
            fuelEfficiency: [
              { $group: { _id: null, avgFuelEfficiencyKmpl: { $avg: '$fuelEfficiencyKmpl' } } },
              { $project: { _id: 0, avgFuelEfficiencyKmpl: { $round: [{ $ifNull: ['$avgFuelEfficiencyKmpl', 0] }, 2] } } },
            ],
          },
        },
      ]).exec(),
      this.shipmentModel.aggregate<ShipmentFacetResult>([
        { $match: { city } },
        {
          $facet: {
            fulfillment: [
              {
                $group: {
                  _id: null,
                  totalShipments: { $sum: 1 },
                  deliveredCount: { $sum: { $cond: [{ $eq: ['$status', 'DELIVERED'] }, 1, 0] } },
                  onTimeCount: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $eq: ['$status', 'DELIVERED'] },
                            { $ne: ['$eta', null] },
                            { $ne: ['$deliveredAt', null] },
                            { $lte: ['$deliveredAt', '$eta'] },
                          ],
                        },
                        1,
                        0,
                      ],
                    },
                  },
                  totalWeightDeliveredKg: {
                    $sum: {
                      $cond: [
                        { $eq: ['$status', 'DELIVERED'] },
                        '$weightKg',
                        0,
                      ],
                    },
                  },
                },
              },
              {
                $project: {
                  _id: 0,
                  totalShipments: 1,
                  deliveredCount: 1,
                  totalWeightDeliveredKg: 1,
                  onTimeSlaPct: {
                    $cond: [
                      { $eq: ['$deliveredCount', 0] },
                      0,
                      { $round: [{ $multiply: [{ $divide: ['$onTimeCount', '$deliveredCount'] }, 100] }, 1] },
                    ],
                  },
                },
              },
            ],
            dailyFuel: [
              {
                $group: {
                  _id: {
                    $dateToString: {
                      format: '%Y-%m-%d',
                      date: { $ifNull: ['$deliveredAt', '$createdAt'] },
                    },
                  },
                  estimatedDistanceKm: { $sum: { $ifNull: ['$estimatedDistanceKm', 0] } },
                },
              },
              {
                $project: {
                  _id: 0,
                  date: '$_id',
                  optimizedFuelL: { $round: [{ $divide: ['$estimatedDistanceKm', 8.5] }, 2] },
                  unoptimizedFuelL: { $round: [{ $divide: ['$estimatedDistanceKm', 6.8] }, 2] },
                },
              },
              { $sort: { date: 1 } },
            ],
          },
        },
      ]).exec(),
    ]);

    const driverResult = driverFacets[0];
    const shipmentResult = shipmentFacets[0];
    const statusRows = driverResult?.status ?? [];
    const statusBreakdown: Record<DriverStatus, number> = {
      ACTIVE: 0,
      IDLE: 0,
      OFFLINE: 0,
    };
    for (const row of statusRows) statusBreakdown[row._id] = row.count;

    const fulfillment = shipmentResult?.fulfillment[0];
    return {
      city,
      fleet: {
        statusBreakdown,
        avgFuelEfficiencyKmpl: driverResult?.fuelEfficiency[0]?.avgFuelEfficiencyKmpl ?? 0,
      },
      shipments: {
        totalShipments: fulfillment?.totalShipments ?? 0,
        deliveredCount: fulfillment?.deliveredCount ?? 0,
        onTimeSlaPct: fulfillment?.onTimeSlaPct ?? 0,
        totalWeightDeliveredKg: fulfillment?.totalWeightDeliveredKg ?? 0,
      },
      dailyFuelSeries: shipmentResult?.dailyFuel ?? [],
    };
  }
}
