import type { DeliveryStop, Driver } from '../types/fleet';
import type { BackendDriver, BackendShipment } from '../types/backend';
import { CITY_HUBS } from '../data/mockFleet';
import type { Shipment, UnassignedOrder } from '../context/FleetContext';

function mapShipmentStatus(status: BackendShipment['status']): Shipment['status'] {
  switch (status) {
    case 'UNASSIGNED':
      return 'PLACED';
    case 'PENDING':
      return 'PICKED_UP';
    case 'IN_TRANSIT':
      return 'IN_TRANSIT';
    case 'DELIVERED':
      return 'DELIVERED';
  }
}

function backendPointToCoordinates(point: BackendShipment['location']) {
  return { lng: point.coordinates[0], lat: point.coordinates[1] };
}

export function mapBackendShipmentStop(shipment: BackendShipment): DeliveryStop {
  const coordinates = backendPointToCoordinates(shipment.location);
  return {
    id: shipment._id,
    sequence: shipment.sequence ?? 0,
    address: shipment.address,
    coordinates,
    status: shipment.status === 'DELIVERED'
      ? 'DELIVERED'
      : shipment.status === 'IN_TRANSIT'
        ? 'IN_TRANSIT'
        : 'PENDING',
    customerName: shipment.customerName,
    customerPhone: shipment.customerPhone,
    packageWeightKg: shipment.weightKg,
  };
}

export function mapBackendDriver(
  document: BackendDriver,
  shipments: BackendShipment[],
): Driver {
  const ring = document.territoryPolygon.coordinates[0] ?? [];
  const territoryPolygon = ring.slice(0, -1).map(([lng, lat]) => ({ lat, lng }));
  const validColor = ['#10B981', '#F97316', '#F59E0B'].find(
    (color) => color === document.territoryColor,
  );
  if (!validColor) throw new Error(`Driver ${document._id} has an unsupported territory color.`);

  return {
    id: document._id,
    name: document.name,
    city: document.city,
    territoryName: document.territoryName,
    territoryColor: validColor as Driver['territoryColor'],
    territoryPolygon,
    vehicleNumber: document.vehicleNumber,
    status: document.status,
    shiftStatus: document.status === 'IDLE' || document.status === 'OFFLINE' ? 'ON_BREAK' : 'ON_DUTY',
    currentLocation: {
      lat: document.currentLocation.coordinates[1],
      lng: document.currentLocation.coordinates[0],
    },
    stops: shipments
      .filter((shipment) => shipment.assignedDriverId === document._id)
      .map(mapBackendShipmentStop)
      .sort((a, b) => a.sequence - b.sequence),
    fuelEfficiencyKmPerLitre: document.fuelEfficiencyKmpl,
    distanceDrivenKm: 0,
  };
}

export function mapBackendShipment(document: BackendShipment): Shipment {
  const etaDate = document.eta ? new Date(document.eta) : new Date(Date.now() + 35 * 60_000);
  const createdAt = document.createdAt || new Date().toISOString();
  const pickupLocation = document.pickupLocation
    ? backendPointToCoordinates(document.pickupLocation)
    : CITY_HUBS[document.city].center;
  return {
    id: document._id,
    customerId: document.customerId,
    city: document.city,
    customerName: document.customerName,
    customerPhone: document.customerPhone ?? '',
    pickupAddress: document.pickupAddress ?? `${document.city} Dispatch Hub`,
    dropoffAddress: document.address || `${document.zone}, ${document.city}`,
    pickupCoordinates: pickupLocation,
    coordinates: backendPointToCoordinates(document.location),
    packageWeightKg: document.weightKg,
    priority: document.priority,
    status: mapShipmentStatus(document.status),
    ...(document.assignedDriverId ? { driverId: document.assignedDriverId, stopId: document._id } : {}),
    createdAt,
    estimatedMinutes: Math.max(0, Math.ceil((etaDate.getTime() - Date.now()) / 60_000)),
    etaExpiresAt: etaDate.toISOString(),
  };
}

export function mapBackendOrder(document: BackendShipment): UnassignedOrder {
  if (document.status !== 'UNASSIGNED') {
    throw new Error(`Shipment ${document._id} is not unassigned.`);
  }
  const shipment = mapBackendShipment(document);
  const initials = shipment.customerName
    .split(/\s+/)
    .map((part) => part[0] ?? '')
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return {
    ...shipment,
    initials,
    etaExpiresAt: shipment.etaExpiresAt,
  };
}
