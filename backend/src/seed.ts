import 'dotenv/config';
import mongoose, { Types } from 'mongoose';
import { User, UserSchema } from './users/user.schema.js';
import { Driver, DriverSchema } from './drivers/driver.schema.js';
import { Shipment, ShipmentSchema } from './shipments/shipment.schema.js';
import { hash } from 'bcryptjs';
import type { City } from './common/domain.js';

interface SeedDriver {
  key: string;
  name: string;
  vehicleNumber: string;
  vehicleType: 'BIKE' | 'VAN' | 'TRUCK';
  city: City;
  status: 'ACTIVE' | 'IDLE' | 'OFFLINE';
  fuelEfficiencyKmpl: number;
  fuelRemainingPct: number;
  territoryName: string;
  territoryColor: '#10B981' | '#F97316' | '#F59E0B';
  center: [number, number];
  radius: [number, number];
}

function territoryRing([lng, lat]: [number, number], [lngRadius, latRadius]: [number, number]) {
  return [[
    [lng - lngRadius, lat - latRadius],
    [lng + lngRadius, lat - latRadius],
    [lng + lngRadius, lat + latRadius],
    [lng - lngRadius, lat + latRadius],
    [lng - lngRadius, lat - latRadius],
  ]];
}

const DRIVERS: SeedDriver[] = [
  {
    key: 'drv-pun-1',
    name: 'Rohan Kulkarni',
    vehicleNumber: 'MH 12 PQ 4821',
    vehicleType: 'VAN',
    city: 'Pune',
    status: 'ACTIVE',
    fuelEfficiencyKmpl: 8.4,
    fuelRemainingPct: 76,
    territoryName: 'Hinjawadi North',
    territoryColor: '#10B981',
    center: [73.7389, 18.5913],
    radius: [0.07, 0.05],
  },
  {
    key: 'drv-pun-2',
    name: 'Ananya Deshmukh',
    vehicleNumber: 'MH 14 KT 9076',
    vehicleType: 'BIKE',
    city: 'Pune',
    status: 'IDLE',
    fuelEfficiencyKmpl: 9.1,
    fuelRemainingPct: 58,
    territoryName: 'Wakad & Baner',
    territoryColor: '#F97316',
    center: [73.7868, 18.559],
    radius: [0.04, 0.035],
  },
  {
    key: 'drv-mum-1',
    name: 'Aarav Mehta',
    vehicleNumber: 'MH 02 RN 1842',
    vehicleType: 'VAN',
    city: 'Mumbai',
    status: 'ACTIVE',
    fuelEfficiencyKmpl: 7.9,
    fuelRemainingPct: 83,
    territoryName: 'Andheri Coast',
    territoryColor: '#10B981',
    center: [72.8277, 19.1363],
    radius: [0.035, 0.03],
  },
  {
    key: 'drv-mum-2',
    name: 'Isha Rao',
    vehicleNumber: 'MH 01 KL 6031',
    vehicleType: 'BIKE',
    city: 'Mumbai',
    status: 'ACTIVE',
    fuelEfficiencyKmpl: 9.3,
    fuelRemainingPct: 64,
    territoryName: 'Bandra Central',
    territoryColor: '#F97316',
    center: [72.8295, 19.0596],
    radius: [0.035, 0.03],
  },
  {
    key: 'drv-blr-1',
    name: 'Anil Kumar',
    vehicleNumber: 'KA 03 MN 5418',
    vehicleType: 'VAN',
    city: 'Bengaluru',
    status: 'ACTIVE',
    fuelEfficiencyKmpl: 8.2,
    fuelRemainingPct: 71,
    territoryName: 'Indiranagar Central',
    territoryColor: '#10B981',
    center: [77.6408, 12.9784],
    radius: [0.04, 0.03],
  },
  {
    key: 'drv-blr-2',
    name: 'Neha Shetty',
    vehicleNumber: 'KA 51 JK 3926',
    vehicleType: 'BIKE',
    city: 'Bengaluru',
    status: 'IDLE',
    fuelEfficiencyKmpl: 9.5,
    fuelRemainingPct: 55,
    territoryName: 'Whitefield East',
    territoryColor: '#F59E0B',
    center: [77.75, 12.9698],
    radius: [0.04, 0.03],
  },
  {
    key: 'drv-hyd-1',
    name: 'Sana Reddy',
    vehicleNumber: 'TS 09 GH 4163',
    vehicleType: 'VAN',
    city: 'Hyderabad',
    status: 'ACTIVE',
    fuelEfficiencyKmpl: 8.6,
    fuelRemainingPct: 88,
    territoryName: 'HITEC Business Park',
    territoryColor: '#10B981',
    center: [78.3772, 17.4435],
    radius: [0.035, 0.03],
  },
  {
    key: 'drv-hyd-2',
    name: 'Arjun Varma',
    vehicleNumber: 'TS 07 LK 8520',
    vehicleType: 'BIKE',
    city: 'Hyderabad',
    status: 'ACTIVE',
    fuelEfficiencyKmpl: 9.2,
    fuelRemainingPct: 61,
    territoryName: 'Gachibowli West',
    territoryColor: '#F97316',
    center: [78.3489, 17.4401],
    radius: [0.035, 0.03],
  },
];

const CITY_CENTERS: Record<City, [number, number]> = {
  Pune: [73.7389, 18.5913],
  Mumbai: [72.855, 19.103],
  Bengaluru: [77.6412, 12.9716],
  Hyderabad: [78.386, 17.4399],
};

function distanceEstimate(city: City, [lng, lat]: [number, number]): number {
  const [centerLng, centerLat] = CITY_CENTERS[city];
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latDelta = toRadians(lat - centerLat);
  const lngDelta = toRadians(lng - centerLng);
  const value =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(toRadians(centerLat)) * Math.cos(toRadians(lat)) * Math.sin(lngDelta / 2) ** 2;
  return Math.max(2, Math.round(6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value)) * 1.8 * 10) / 10);
}

async function seed() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI must be set before seeding.');
  await mongoose.connect(uri);

  const userModel = mongoose.model(User.name, UserSchema);
  const driverModel = mongoose.model(Driver.name, DriverSchema);
  const shipmentModel = mongoose.model(Shipment.name, ShipmentSchema);
  const seededDrivers = new Map<string, Types.ObjectId>();
  const seededUsers = new Map<string, Types.ObjectId>();

  for (const driver of DRIVERS) {
    const saved = await driverModel.findOneAndUpdate(
      { vehicleNumber: driver.vehicleNumber },
      {
        $set: {
          name: driver.name,
          vehicleType: driver.vehicleType,
          city: driver.city,
          status: driver.status,
          fuelEfficiencyKmpl: driver.fuelEfficiencyKmpl,
          fuelRemainingPct: driver.fuelRemainingPct,
          territoryName: driver.territoryName,
          territoryColor: driver.territoryColor,
          currentLocation: { type: 'Point', coordinates: driver.center },
          territoryPolygon: { type: 'Polygon', coordinates: territoryRing(driver.center, driver.radius) },
          nextStopSequence:
            driver.key === 'drv-pun-1' || driver.key === 'drv-pun-2' ? 1 : 0,
        },
        $setOnInsert: { _id: new Types.ObjectId() },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    ).exec();
    if (!saved) throw new Error(`Failed to upsert seeded driver ${driver.key}.`);
    seededDrivers.set(driver.key, saved._id);
  }

  const passwordHash = await hash('Password123!', 12);
  const users = [
    { name: 'Alex Morgan', email: 'manager@logiroute.io', role: 'MANAGER' as const },
    {
      name: 'Rohan Kulkarni',
      email: 'driver@logiroute.io',
      role: 'DRIVER' as const,
      driverProfileId: seededDrivers.get('drv-pun-1'),
    },
    { name: 'Apex Electronics', email: 'customer@logiroute.io', role: 'CUSTOMER' as const },
  ];
  for (const user of users) {
    const userFields = {
      name: user.name,
      email: user.email,
      role: user.role,
      passwordHash,
      ...(user.driverProfileId ? { driverProfileId: user.driverProfileId } : {}),
    };
    const savedUser = await userModel.findOneAndUpdate(
      { email: user.email },
      {
        $set: userFields,
        ...(!user.driverProfileId ? { $unset: { driverProfileId: 1 } } : {}),
      },
      { upsert: true, runValidators: true, returnDocument: 'after' },
    ).exec();
    if (!savedUser) throw new Error(`Failed to upsert seeded user ${user.email}.`);
    seededUsers.set(user.email, savedUser._id);
  }

  const demoCustomerId = seededUsers.get('customer@logiroute.io');
  if (!demoCustomerId) throw new Error('Failed to resolve the seeded customer account.');

  const now = new Date();
  const shipments = [
    {
      orderCode: 'LR-PUN-1001',
      customerName: 'Apex Electronics',
      customerId: demoCustomerId,
      customerPhone: '+91 98765 43210',
      city: 'Pune' as const,
      zone: 'Hinjawadi',
      address: 'Hinjawadi Phase 1, Pune',
      pickupAddress: 'Hinjawadi Dispatch Hub, Pune',
      priority: 'Priority' as const,
      weightKg: 3.2,
      status: 'IN_TRANSIT' as const,
      assignedDriverId: seededDrivers.get('drv-pun-1'),
      sequence: 1,
      eta: new Date(now.getTime() + 30 * 60_000),
      deliveryOtp: '123456',
      location: { type: 'Point', coordinates: [73.7389, 18.5913] },
      pickupLocation: { type: 'Point', coordinates: [73.726, 18.591] },
      estimatedDistanceKm: distanceEstimate('Pune', [73.7389, 18.5913]),
    },
    {
      orderCode: 'LR-PUN-1002',
      customerName: 'Kiran Stores',
      customerId: demoCustomerId,
      customerPhone: '+91 98765 43211',
      city: 'Pune' as const,
      zone: 'Baner',
      address: 'Baner High Street, Pune',
      pickupAddress: 'Wakad Dispatch Hub, Pune',
      priority: 'Standard' as const,
      weightKg: 1.8,
      status: 'DELIVERED' as const,
      assignedDriverId: seededDrivers.get('drv-pun-2'),
      sequence: 1,
      eta: new Date(now.getTime() - 20 * 60_000),
      deliveredAt: new Date(now.getTime() - 25 * 60_000),
      deliveryOtp: '123456',
      location: { type: 'Point', coordinates: [73.7868, 18.559] },
      pickupLocation: { type: 'Point', coordinates: [73.7688, 18.5987] },
      estimatedDistanceKm: distanceEstimate('Pune', [73.7868, 18.559]),
    },
    {
      orderCode: 'LR-MUM-1001',
      customerName: 'Rhea Kapoor',
      customerId: demoCustomerId,
      customerPhone: '+91 90000 10001',
      city: 'Mumbai' as const,
      zone: 'Andheri West',
      address: 'Andheri West, Mumbai',
      pickupAddress: 'Andheri Dispatch Hub, Mumbai',
      priority: 'Standard' as const,
      weightKg: 2.4,
      status: 'UNASSIGNED' as const,
      eta: new Date(now.getTime() + 45 * 60_000),
      deliveryOtp: '123456',
      location: { type: 'Point', coordinates: [72.8277, 19.1363] },
      pickupLocation: { type: 'Point', coordinates: [72.855, 19.103] },
      estimatedDistanceKm: distanceEstimate('Mumbai', [72.8277, 19.1363]),
    },
    {
      orderCode: 'LR-BLR-1001',
      customerName: 'Meera Iyer',
      customerId: demoCustomerId,
      customerPhone: '+91 90000 10002',
      city: 'Bengaluru' as const,
      zone: 'Indiranagar',
      address: 'Indiranagar, Bengaluru',
      pickupAddress: 'Indiranagar Dispatch Hub, Bengaluru',
      priority: 'Priority' as const,
      weightKg: 2.6,
      status: 'UNASSIGNED' as const,
      eta: new Date(now.getTime() + 45 * 60_000),
      deliveryOtp: '123456',
      location: { type: 'Point', coordinates: [77.6408, 12.9784] },
      pickupLocation: { type: 'Point', coordinates: [77.6412, 12.9716] },
      estimatedDistanceKm: distanceEstimate('Bengaluru', [77.6408, 12.9784]),
    },
    {
      orderCode: 'LR-HYD-1001',
      customerName: 'Aisha Khan',
      customerId: demoCustomerId,
      customerPhone: '+91 90000 10003',
      city: 'Hyderabad' as const,
      zone: 'HITEC City',
      address: 'HITEC City, Hyderabad',
      pickupAddress: 'HITEC Dispatch Hub, Hyderabad',
      priority: 'Standard' as const,
      weightKg: 4.1,
      status: 'UNASSIGNED' as const,
      eta: new Date(now.getTime() + 45 * 60_000),
      deliveryOtp: '123456',
      location: { type: 'Point', coordinates: [78.3772, 17.4435] },
      pickupLocation: { type: 'Point', coordinates: [78.386, 17.4399] },
      estimatedDistanceKm: distanceEstimate('Hyderabad', [78.3772, 17.4435]),
    },
  ];
  for (const shipment of shipments) {
    const unsetFields: Record<string, 1> = {};
    if (!('assignedDriverId' in shipment)) unsetFields.assignedDriverId = 1;
    if (!('sequence' in shipment)) unsetFields.sequence = 1;
    if (!('deliveredAt' in shipment)) unsetFields.deliveredAt = 1;
    await shipmentModel.updateOne(
      { orderCode: shipment.orderCode },
      {
        $set: shipment,
        ...(Object.keys(unsetFields).length > 0 ? { $unset: unsetFields } : {}),
      },
      { upsert: true, runValidators: true },
    ).exec();
  }

  await mongoose.disconnect();
  console.log(`Seeded ${DRIVERS.length} drivers, ${users.length} demo users, and ${shipments.length} shipments.`);
}

seed().catch(async (error: unknown) => {
  await mongoose.disconnect();
  console.error('Database seed failed.', error);
  process.exitCode = 1;
});
