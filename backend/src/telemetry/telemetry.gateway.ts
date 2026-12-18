import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server } from 'socket.io';
import type { City, ShipmentStatus } from '../common/domain.js';

export interface DriverLocationEvent {
  driverId: string;
  city: City;
  coordinates: [number, number];
  updatedAt: string;
}

export interface ShipmentStatusEvent {
  shipmentId: string;
  orderCode: string;
  status: ShipmentStatus;
  driverId?: string;
  sequence?: number;
  updatedAt: string;
}

@WebSocketGateway({ cors: { origin: 'http://localhost:5173' } })
export class TelemetryGateway {
  @WebSocketServer()
  private server?: Server;

  emitDriverLocationUpdated(event: DriverLocationEvent): void {
    this.server?.emit('driverLocationUpdated', event);
  }

  emitShipmentStatusUpdated(event: ShipmentStatusEvent): void {
    this.server?.emit('shipmentStatusUpdated', event);
  }
}
