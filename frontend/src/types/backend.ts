import type { City, Coordinates } from './fleet';
import type { UserRole } from '../context/FleetContext';

export interface BackendUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  driverProfileId?: string;
}

export interface BackendAuthResponse {
  accessToken: string;
  user: BackendUser;
}

export interface BackendPoint {
  type: 'Point';
  coordinates: [number, number];
}

export interface BackendPolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

export interface BackendDriver {
  _id: string;
  name: string;
  avatarUrl?: string;
  vehicleNumber: string;
  vehicleType: 'BIKE' | 'VAN' | 'TRUCK';
  city: City;
  status: 'ACTIVE' | 'IDLE' | 'OFFLINE';
  fuelEfficiencyKmpl: number;
  fuelRemainingPct: number;
  territoryName: string;
  territoryColor: string;
  currentLocation: BackendPoint;
  territoryPolygon: BackendPolygon;
  nextStopSequence?: number;
}

export type BackendShipmentStatus = 'UNASSIGNED' | 'PENDING' | 'IN_TRANSIT' | 'DELIVERED';

export interface BackendShipment {
  _id: string;
  orderCode: string;
  customerName: string;
  customerId: string;
  customerPhone?: string;
  city: City;
  zone: string;
  address: string;
  pickupAddress?: string;
  pickupLocation?: BackendPoint;
  priority: 'Priority' | 'Standard';
  weightKg: number;
  status: BackendShipmentStatus;
  assignedDriverId?: string | null;
  sequence?: number | null;
  eta?: string | null;
  location: BackendPoint;
  createdAt: string;
  deliveredAt?: string | null;
  estimatedDistanceKm?: number;
}

export interface CreateShipmentPayload {
  customerName: string;
  customerPhone?: string;
  city: City;
  zone: string;
  address: string;
  pickupAddress?: string;
  pickupLocation?: Coordinates;
  priority: 'Priority' | 'Standard';
  weightKg: number;
  location: Coordinates;
}

export interface AnalyticsSummary {
  city: City;
  fleet: {
    statusBreakdown: {
      ACTIVE: number;
      IDLE: number;
      OFFLINE: number;
    };
    avgFuelEfficiencyKmpl: number;
  };
  shipments: {
    totalShipments: number;
    deliveredCount: number;
    onTimeSlaPct: number;
    totalWeightDeliveredKg: number;
  };
  dailyFuelSeries: Array<{
    date: string;
    optimizedFuelL: number;
    unoptimizedFuelL: number;
  }>;
}
