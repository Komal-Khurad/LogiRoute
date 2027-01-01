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

const rawOrigins = process.env.FRONTEND_URL || 'http://localhost:5173';
const origins = rawOrigins.split(',').map((o) => o.trim()).filter(Boolean);

@WebSocketGateway({
  cors: {
    origin: origins.length === 1 ? origins[0] : origins,
    credentials: true,
  },
})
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

