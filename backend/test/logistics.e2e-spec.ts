import { Test, TestingModule } from '@nestjs/testing';
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { getModelToken } from '@nestjs/mongoose';
import { Driver } from '../src/drivers/driver.schema.js';
import { Shipment } from '../src/shipments/shipment.schema.js';

describe('Logistics Workflow (e2e)', () => {
  let app: INestApplication;
  let mongoServer: MongoMemoryServer;

  let managerToken: string;
  let customerToken: string;
  let drvToken: string;
  let hinjawadiDriverId: string;
  let banerDriverId: string;
  let shipmentId: string;
  let driverUserId: string;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ConfigService)
      .useValue({
        get: (key: string) => {
          if (key === 'JWT_SECRET') return 'test-secret';
          if (key === 'MONGO_URI') return mongoServer.getUri();
          return process.env[key];
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.enableCors({ origin: '*' });
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    await app.get(getModelToken(Driver.name)).createIndexes();
    await app.get(getModelToken(Shipment.name)).createIndexes();

    const UserModel = app.get(getModelToken('User'));
    await UserModel.deleteMany({});
    await app.get(getModelToken(Driver.name)).deleteMany({});
    await app.get(getModelToken(Shipment.name)).deleteMany({});

    const bcrypt = await import('bcryptjs');
    const passwordHash = await bcrypt.hash('securePassword123', 10);

    await new UserModel({ name: 'Manager', email: 'manager@test.io', passwordHash, role: 'MANAGER' }).save();
    const driverUser = await new UserModel({ name: 'Driver', email: 'driver@test.io', passwordHash, role: 'DRIVER' }).save();
    driverUserId = driverUser._id.toString();
    await new UserModel({ name: 'Customer', email: 'customer@test.io', passwordHash, role: 'CUSTOMER' }).save();

    const login = async (email: string) => {
      const res = await request(app.getHttpServer()).post('/api/auth/login').send({ email, password: 'securePassword123' });
      expect([200, 201]).toContain(res.status);
      expect(res.body.accessToken).toBeDefined();
      return res.body.accessToken;
    };

    managerToken = await login('manager@test.io');
    customerToken = await login('customer@test.io');
    drvToken = await login('driver@test.io');

    const drv1 = await new (app.get(getModelToken(Driver.name)))({
      name: 'Hinjawadi', vehicleNumber: 'MH-12-1', vehicleType: 'VAN', city: 'Pune', status: 'ACTIVE',
      fuelEfficiencyKmpl: 12, fuelRemainingPct: 80, territoryName: 'Hinjawadi', territoryColor: '#10B981',
      currentLocation: { type: 'Point', coordinates: [73.74, 18.58] },
      territoryPolygon: { type: 'Polygon', coordinates: [[[73.70, 18.55], [73.78, 18.55], [73.78, 18.62], [73.70, 18.62], [73.70, 18.55]]] },
    }).save();
    hinjawadiDriverId = drv1._id.toString();

    const drv2 = await new (app.get(getModelToken(Driver.name)))({
      name: 'Baner', vehicleNumber: 'MH-12-2', vehicleType: 'VAN', city: 'Pune', status: 'ACTIVE',
      fuelEfficiencyKmpl: 11, fuelRemainingPct: 85, territoryName: 'Baner', territoryColor: '#F97316',
      currentLocation: { type: 'Point', coordinates: [73.82, 18.56] },
      territoryPolygon: { type: 'Polygon', coordinates: [[[73.79, 18.53], [73.88, 18.53], [73.88, 18.59], [73.79, 18.59], [73.79, 18.53]]] },
    }).save();
    banerDriverId = drv2._id.toString();
  }, 60_000);

  afterAll(async () => {
    if (app) await app.close();
    if (mongoServer) await mongoServer.stop();
  }, 30_000);

  it('runs complete multi-role geospatial assignment and delivery workflow', async () => {
    const bookRes = await request(app.getHttpServer())
      .post('/api/shipments')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Store',
        customerPhone: '12345678901',
        city: 'Pune',
        zone: 'Hinjawadi',
        address: 'Pune Test Address',
        priority: 'Standard',
        weightKg: 2.5,
        location: { lng: 73.745, lat: 18.585 },
      });
    if (bookRes.status !== 201) console.error('Shipment creation error:', bookRes.body);
    expect(bookRes.status).toEqual(201);


    shipmentId = bookRes.body._id;

    const rbacRes = await request(app.getHttpServer())
      .patch(`/api/shipments/${shipmentId}/assign`)
      .set('Authorization', `Bearer ${drvToken}`)
      .send({ driverId: hinjawadiDriverId });
    expect(rbacRes.status).toEqual(403);

    const badGeoRes = await request(app.getHttpServer())
      .patch(`/api/shipments/${shipmentId}/assign`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ driverId: banerDriverId });
    expect(badGeoRes.status).toEqual(400);

    const goodGeoRes = await request(app.getHttpServer())
      .patch(`/api/shipments/${shipmentId}/assign`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ driverId: hinjawadiDriverId });
    expect(goodGeoRes.status).toEqual(200);
    expect(goodGeoRes.body.status).toEqual('PENDING');

    const sDoc = await app.get(getModelToken(Shipment.name)).findById(shipmentId).select('+deliveryOtp').exec();
    const otp = sDoc.deliveryOtp;

    await app.get(getModelToken('User')).findByIdAndUpdate(driverUserId, { driverProfileId: new mongoose.Types.ObjectId(hinjawadiDriverId) });
    
    // Refresh the driver token so it includes the updated driverProfileId in the payload if needed
    // Actually, in the test code, let's just re-login to get a fresh token with correct claims if it's stateless
    const login = async (email: string) => {
        const res = await request(app.getHttpServer()).post('/api/auth/login').send({ email, password: 'securePassword123' });
        return res.body.accessToken;
      };
    drvToken = await login('driver@test.io');

    const delRes = await request(app.getHttpServer())
      .patch(`/api/shipments/${shipmentId}/deliver`)
      .set('Authorization', `Bearer ${drvToken}`)
      .send({ otp });
    expect(delRes.status).toEqual(200);
    expect(delRes.body.status).toEqual('DELIVERED');

    const summaryRes = await request(app.getHttpServer())
      .get('/api/analytics/summary?city=Pune')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(summaryRes.status).toEqual(200);
    expect(summaryRes.body.shipments.deliveredCount).toBeGreaterThanOrEqual(1);
  }, 30_000);
});




