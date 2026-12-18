# LogiRoute API

NestJS, MongoDB, and Socket.IO backend for the LogiRoute dispatch frontend.

## Setup

```bash
npm install
Copy-Item .env.example .env
npm run build
npm run start:dev
```

Set `MONGO_URI`, `JWT_SECRET`, `PORT` and `ENABLE_CLUSTERING` in `.env`. The example secret is for local development only; use a strong private value in deployed environments. The API listens on port `5000` by default, serves routes under `/api`, and allows browser requests from `http://localhost:5173`.

Seed demo users, drivers, territories, and shipments into the configured database:

```bash
npm run seed
```

Demo accounts use password `Password123!`:

| Role | Email |
| --- | --- |
| Manager | `manager@logiroute.io` |
| Driver | `driver@logiroute.io` |
| Customer | `customer@logiroute.io` |

## API

Except for registration and login, endpoints require `Authorization: Bearer <accessToken>`.

- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/drivers?city=Pune`, `GET /api/drivers/eligible?city=Pune&lng=73.7688&lat=18.5987`
- `PATCH /api/drivers/:id/location`
- `GET /api/shipments?city=Pune`, `POST /api/shipments`
- `PATCH /api/shipments/:id/assign`, `PATCH /api/shipments/:id/deliver`
- `GET /api/analytics/summary?city=Pune`

Driver territory eligibility is checked in MongoDB with GeoJSON `$geoIntersects`. Socket.IO emits `driverLocationUpdated` and `shipmentStatusUpdated`.

## Validation

```bash
npm run build
npm run lint
npm test
```
