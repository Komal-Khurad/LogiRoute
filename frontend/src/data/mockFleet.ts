import type { Coordinates, City, Driver } from '../types/fleet';

export interface CityHub {
  center: Coordinates;
  defaultZoom: number;
  neighborhoods: Record<string, Coordinates>;
}

export const CITY_HUBS: Record<City, CityHub> = {
  Pune: {
    center: { lat: 18.5913, lng: 73.7389 },
    defaultZoom: 13,
    neighborhoods: {
      Hinjawadi: { lat: 18.5913, lng: 73.7389 },
      Wakad: { lat: 18.5987, lng: 73.7688 },
      Baner: { lat: 18.559, lng: 73.7868 },
      Tathawade: { lat: 18.6192, lng: 73.7464 },
    },
  },
  Mumbai: {
    center: { lat: 19.103, lng: 72.855 },
    defaultZoom: 12,
    neighborhoods: {
      'Andheri West': { lat: 19.1363, lng: 72.8277 },
      Bandra: { lat: 19.0596, lng: 72.8295 },
      Powai: { lat: 19.1176, lng: 72.906 },
      'Lower Parel': { lat: 18.9987, lng: 72.8302 },
    },
  },
  Bengaluru: {
    center: { lat: 12.9716, lng: 77.6412 },
    defaultZoom: 12,
    neighborhoods: {
      Whitefield: { lat: 12.9698, lng: 77.75 },
      Indiranagar: { lat: 12.9784, lng: 77.6408 },
      Koramangala: { lat: 12.9352, lng: 77.6245 },
      'HSR Layout': { lat: 12.9116, lng: 77.6389 },
    },
  },
  Hyderabad: {
    center: { lat: 17.4399, lng: 78.386 },
    defaultZoom: 12,
    neighborhoods: {
      'HITEC City': { lat: 17.4435, lng: 78.3772 },
      Gachibowli: { lat: 17.4401, lng: 78.3489 },
      Madhapur: { lat: 17.4483, lng: 78.3915 },
      'Jubilee Hills': { lat: 17.4325, lng: 78.407 },
    },
  },
};

const territory = (lat: number, lng: number, latOffset = 0.018, lngOffset = 0.023): Coordinates[] => [
  { lat: lat - latOffset, lng: lng - lngOffset },
  { lat: lat - latOffset, lng: lng + lngOffset },
  { lat: lat + latOffset, lng: lng + lngOffset },
  { lat: lat + latOffset, lng: lng - lngOffset },
];

function cityDriver(
  id: string,
  name: string,
  city: City,
  neighborhood: string,
  vehicleNumber: string,
  territoryName: string,
  territoryColor: Driver['territoryColor'],
  status: Driver['status'] = 'ACTIVE',
): Driver {
  const location = CITY_HUBS[city].neighborhoods[neighborhood];
  return {
    id,
    name,
    city,
    territoryName,
    territoryColor,
    territoryPolygon: territory(location.lat, location.lng, 0.015, 0.019),
    vehicleNumber,
    status,
    shiftStatus: status === 'IDLE' ? 'ON_BREAK' : 'ON_DUTY',
    distanceDrivenKm: 45.2,
    fuelEfficiencyKmPerLitre: 8.6,
    currentLocation: location,
    stops: [],
  };
}

export const ADDITIONAL_DRIVERS: Driver[] = [
  cityDriver('mum-1', 'Aarav Mehta', 'Mumbai', 'Andheri West', 'MH 02 RN 1842', 'Andheri Coast', '#10B981'),
  cityDriver('mum-2', 'Isha Rao', 'Mumbai', 'Bandra', 'MH 01 KL 6031', 'Bandra Central', '#F97316'),
  cityDriver('mum-3', 'Kabir Shah', 'Mumbai', 'Powai', 'MH 03 QS 7784', 'Powai Lakeside', '#F59E0B'),
  cityDriver('mum-4', 'Nisha Fernandes', 'Mumbai', 'Lower Parel', 'MH 01 BT 9240', 'Lower Parel Loop', '#10B981'),
  cityDriver('blr-1', 'Anil Kumar', 'Bengaluru', 'Whitefield', 'KA 03 MN 5418', 'Whitefield East', '#10B981'),
  cityDriver('blr-2', 'Diya Nair', 'Bengaluru', 'Indiranagar', 'KA 03 RS 2671', 'Indiranagar Central', '#F97316'),
  cityDriver('blr-3', 'Vikram Rao', 'Bengaluru', 'Koramangala', 'KA 05 PV 8034', 'Koramangala South', '#F59E0B'),
  cityDriver('blr-4', 'Neha Shetty', 'Bengaluru', 'HSR Layout', 'KA 51 JK 3926', 'HSR Sector Loop', '#10B981'),
  cityDriver('hyd-1', 'Sana Reddy', 'Hyderabad', 'HITEC City', 'TS 09 GH 4163', 'HITEC Business Park', '#10B981'),
  cityDriver('hyd-2', 'Arjun Varma', 'Hyderabad', 'Gachibowli', 'TS 07 LK 8520', 'Gachibowli West', '#F97316'),
  cityDriver('hyd-3', 'Maya Rao', 'Hyderabad', 'Madhapur', 'TS 08 MN 6305', 'Madhapur Core', '#F59E0B'),
  cityDriver('hyd-4', 'Ravi Naidu', 'Hyderabad', 'Jubilee Hills', 'TS 10 PQ 1974', 'Jubilee Hills North', '#10B981'),
];

export interface MockCityOrder {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  city: City;
  pickupAddress: string;
  dropoffAddress: string;
  pickupCoordinates: Coordinates;
  coordinates: Coordinates;
  packageWeightKg: number;
  priority: 'Priority' | 'Standard';
  initials: string;
}

function cityOrder(
  id: string,
  customerId: string,
  customerName: string,
  city: City,
  pickupNeighborhood: string,
  dropoffNeighborhood: string,
  priority: 'Priority' | 'Standard',
): MockCityOrder {
  const neighborhoods = CITY_HUBS[city].neighborhoods;
  return {
    id,
    customerId,
    customerName,
    customerPhone: '+91 90000 10000',
    city,
    pickupAddress: `${pickupNeighborhood}, ${city}`,
    dropoffAddress: `${dropoffNeighborhood}, ${city}`,
    pickupCoordinates: neighborhoods[pickupNeighborhood],
    coordinates: neighborhoods[dropoffNeighborhood],
    packageWeightKg: 2.6,
    priority,
    initials: customerName.split(/\s+/).map((part) => part[0] ?? '').slice(0, 2).join('').toUpperCase(),
  };
}

export const ADDITIONAL_ORDERS: MockCityOrder[] = [
  cityOrder('mum-101', 'customer-mumbai-1', 'Rhea Kapoor', 'Mumbai', 'Andheri West', 'Bandra', 'Priority'),
  cityOrder('mum-102', 'customer-mumbai-2', 'Omkar Patil', 'Mumbai', 'Powai', 'Lower Parel', 'Standard'),
  cityOrder('blr-101', 'customer-bengaluru-1', 'Meera Iyer', 'Bengaluru', 'Indiranagar', 'Koramangala', 'Priority'),
  cityOrder('blr-102', 'customer-bengaluru-2', 'Karthik Rao', 'Bengaluru', 'Whitefield', 'HSR Layout', 'Standard'),
  cityOrder('hyd-101', 'customer-hyderabad-1', 'Aisha Khan', 'Hyderabad', 'HITEC City', 'Gachibowli', 'Priority'),
  cityOrder('hyd-102', 'customer-hyderabad-2', 'Pranav Reddy', 'Hyderabad', 'Madhapur', 'Jubilee Hills', 'Standard'),
];
