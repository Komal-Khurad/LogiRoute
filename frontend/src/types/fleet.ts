export interface Coordinates {
  lat: number;
  lng: number;
}

export type City = 'Pune' | 'Mumbai' | 'Bengaluru' | 'Hyderabad';

export interface DeliveryStop {
  id: string;
  address: string;
  coordinates: Coordinates;
  status: 'PENDING' | 'IN_TRANSIT' | 'DELIVERED';
  sequence: number;
  customerName?: string;
  customerPhone?: string;
  packageWeightKg?: number;
  proofOfDelivery?: {
    method: 'OTP' | 'SIGNATURE';
    submittedAt: string;
    reference?: string;
  };
}

export interface Driver {
  id: string;
  name: string;
  city: City;
  territoryName: string;
  territoryColor: '#10B981' | '#F97316' | '#F59E0B';
  territoryPolygon: Coordinates[];
  vehicleNumber: string;
  status: 'ACTIVE' | 'IDLE' | 'OFFLINE';
  currentLocation: Coordinates;
  stops: DeliveryStop[];
  shiftStatus?: 'ON_DUTY' | 'ON_BREAK';
  distanceDrivenKm?: number;
  fuelEfficiencyKmPerLitre?: number;
}
