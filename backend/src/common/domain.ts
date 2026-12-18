export const CITIES = ['Pune', 'Mumbai', 'Bengaluru', 'Hyderabad'] as const;
export type City = (typeof CITIES)[number];

export const USER_ROLES = ['MANAGER', 'DRIVER', 'CUSTOMER'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const DRIVER_STATUSES = ['ACTIVE', 'IDLE', 'OFFLINE'] as const;
export type DriverStatus = (typeof DRIVER_STATUSES)[number];

export const SHIPMENT_STATUSES = ['UNASSIGNED', 'PENDING', 'IN_TRANSIT', 'DELIVERED'] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const SHIPMENT_PRIORITIES = ['Priority', 'Standard'] as const;
export type ShipmentPriority = (typeof SHIPMENT_PRIORITIES)[number];
