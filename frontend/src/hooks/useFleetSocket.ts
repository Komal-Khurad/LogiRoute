import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import type { City } from '../types/fleet';
import type { BackendShipmentStatus } from '../types/backend';

export interface DriverLocationUpdatedEvent {
  driverId: string;
  city: City;
  coordinates: [number, number];
  updatedAt: string;
}

export interface ShipmentStatusUpdatedEvent {
  shipmentId: string;
  orderCode: string;
  status: BackendShipmentStatus;
  driverId?: string;
  sequence?: number;
  updatedAt: string;
}

interface UseFleetSocketOptions {
  enabled: boolean;
  onDriverLocationUpdated: (event: DriverLocationUpdatedEvent) => void;
  onShipmentStatusUpdated: (event: ShipmentStatusUpdatedEvent) => void;
}

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function useFleetSocket({
  enabled,
  onDriverLocationUpdated,
  onShipmentStatusUpdated,
}: UseFleetSocketOptions) {
  const handlers = useRef({ onDriverLocationUpdated, onShipmentStatusUpdated });

  useEffect(() => {
    handlers.current = { onDriverLocationUpdated, onShipmentStatusUpdated };
  }, [onDriverLocationUpdated, onShipmentStatusUpdated]);

  useEffect(() => {
    if (!enabled) return;
    const socket = io(SOCKET_URL);
    const handleDriverLocationUpdated = (event: DriverLocationUpdatedEvent) =>
      handlers.current.onDriverLocationUpdated(event);
    const handleShipmentStatusUpdated = (event: ShipmentStatusUpdatedEvent) =>
      handlers.current.onShipmentStatusUpdated(event);
    socket.on('driverLocationUpdated', handleDriverLocationUpdated);
    socket.on('shipmentStatusUpdated', handleShipmentStatusUpdated);
    return () => {
      socket.off('driverLocationUpdated', handleDriverLocationUpdated);
      socket.off('shipmentStatusUpdated', handleShipmentStatusUpdated);
      socket.disconnect();
    };
  }, [enabled]);
}
