export interface Coordinates {
  lat: number;
  lng: number;
}

export interface DeliveryStop {
  id: string;
  address: string;
  coordinates: Coordinates;
  status: 'PENDING' | 'IN_TRANSIT' | 'DELIVERED';
  sequence: number;
}

export interface Driver {
  id: string;
  name: string;
  vehicleNumber: string;
  status: 'ACTIVE' | 'IDLE' | 'OFFLINE';
  currentLocation: Coordinates;
  stops: DeliveryStop[];
}
