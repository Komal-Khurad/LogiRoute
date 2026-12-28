# LogiRoute

### A live dispatch control tower for the last mile

LogiRoute connects dispatch teams, drivers, and customers through a role-based delivery operations workspace. The React frontend can use the NestJS/MongoDB API for live accounts, shipment operations, GPS updates, and analytics, with a local demo-data mode available when the API is unavailable.

![NestJS](https://img.shields.io/badge/NestJS-064E3B?logo=nestjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-10B981?logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React-F59E0B?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-F97316?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-10B981?logo=vite&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-F59E0B?logo=leaflet&logoColor=white)

## Features

### Role-based workspaces and demo access

- **Dispatch Managers — Control Tower:** Monitor the fleet and shipments, switch city hubs, inspect driver territories, assign eligible drivers, and review fuel and SLA analytics.
- **Delivery Drivers — Mobile Field Cockpit:** Review assigned stops, update location and shift status, and submit proof of delivery. The local demo supports a four-digit OTP (`1234`) or signature confirmation; the live API requires the shipment's six-digit customer OTP.
- **Customers and Merchants — Live Rider Radar:** Book shipments and follow delivery progress and rider locations.
- **One-click demo switcher:** Open the manager, driver, or customer workspace from the sign-in screen. Seeded credentials are also available for direct authentication.
- Backend authorization uses JWT authentication and role guards. Self-service registration is restricted to customer accounts.

### Multi-city dispatch and geofencing

- Switch between **Pune, Mumbai, Bengaluru, and Hyderabad** in the dispatch workspace.
- View driver territories and shipment locations on Leaflet maps.
- Drivers store GeoJSON territory polygons indexed with `2dsphere`. Eligible-driver lookups and shipment assignment use MongoDB `$geoIntersects`, together with city and availability checks, to restrict assignments to drivers whose territory covers the shipment drop-off.

### Live operations and analytics

- Driver location changes are submitted through the authenticated driver-location API. The backend publishes `driverLocationUpdated` and `shipmentStatusUpdated` events over Socket.IO, which connected frontend clients consume for live updates.
- Optional Node.js clustering is available with `ENABLE_CLUSTERING=true`. The Socket.IO gateway currently emits events from each process; multi-worker deployments that need shared event fan-out should configure a shared Socket.IO adapter.
- MongoDB aggregation pipelines calculate fleet fuel-efficiency, shipment fulfillment, on-time SLA, and daily fuel comparison metrics for manager charts.
- The frontend includes map-based operations, fuel/SLA charts, and local GPS simulation for demo use.

## Architecture

```mermaid
flowchart LR
    Browser["React + TypeScript frontend<br/>Vite · Leaflet · Recharts"]
    API["NestJS REST API<br/>JWT · role guards · validation"]
    DB[("MongoDB<br/>users · drivers · shipments")]
    Socket["Socket.IO gateway<br/>location and shipment events"]

    Browser -->|"REST: auth, GPS, shipments, analytics"| API
    API --> DB
    API -->|"publish live events"| Socket
    Socket -->|"driverLocationUpdated<br/>shipmentStatusUpdated"| Browser
```

The backend API uses the `/api` prefix and listens on port `5000` by default. The frontend defaults to `http://localhost:5000/api` for REST and `http://localhost:5000` for Socket.IO.

## Demo accounts

Run the backend seed command to create these accounts and sample fleet/shipment data. All seeded accounts use password **`Password123!`**.

| Workspace | Email | Password |
| --- | --- | --- |
| Dispatch Manager | `manager@logiroute.io` | `Password123!` |
| Delivery Driver | `driver@logiroute.io` | `Password123!` |
| Customer / Merchant | `customer@logiroute.io` | `Password123!` |

## API overview

Except for registration and login, endpoints require `Authorization: Bearer <accessToken>`.

| Area | Endpoints |
| --- | --- |
| `auth` | `POST /api/auth/register`, `POST /api/auth/login` |
| `drivers` | `GET /api/drivers?city=Pune`, `GET /api/drivers/eligible?city=Pune&lng=73.7688&lat=18.5987`, `PATCH /api/drivers/:id/location` |
| `shipments` | `GET /api/shipments?city=Pune`, `POST /api/shipments`, `PATCH /api/shipments/:id/assign`, `PATCH /api/shipments/:id/deliver` |
| `analytics` | `GET /api/analytics/summary?city=Pune` |

## Testing & Quality Assurance

The backend repository includes a comprehensive testing suite utilizing Vitest and MongoDB Memory Server to ensure robust business logic and integration reliability.

### Unit Testing (`npm test`)
Isolated service-level testing validating core domain logic:
*   **AuthService:** Validates robust password hashing mechanisms, JWT signing/verification, and security handling for invalid credentials.
*   **ShipmentsService:** Verifies geospatial boundary enforcement via `$geoIntersects` filters, deterministic stop sequence incrementing, and secure 4-digit Proof of Delivery (PoD) OTP verification.
*   **AnalyticsService:** Ensures accurate MongoDB aggregation pipeline execution for fleet metrics.

### End-to-End Integration Testing (`npm run test:e2e`)
Full-system HTTP lifecycle verification using `supertest` against a dedicated `mongodb-memory-server` instance.
*   **Geospatial Integrity:** Validates live `2dsphere` index behavior and `$geoIntersects` assignment dispatch enforcement for driver territory polygons.
*   **Role-Based Access Control (RBAC):** Ensures proper security guards and `403 Forbidden` responses for unauthorized access attempts.
*   **Workflow Completion:** Tests the end-to-end shipment lifecycle from booking through assignment, delivery, and final analytics aggregation.

## Repository structure

```text
LogiRoute/
├── backend/
│   ├── src/
│   │   ├── analytics/       # Manager metrics and aggregation queries
│   │   ├── auth/            # Login, registration, JWT and role guards
│   │   ├── common/          # Shared domain types and request pipes
│   │   ├── drivers/         # Driver records, territories and GPS updates
│   │   ├── routes/          # Route module
│   │   ├── shipments/       # Booking, assignment and delivery proof
│   │   ├── telemetry/       # Socket.IO gateway
│   │   ├── users/           # User records
│   │   ├── app.module.ts
│   │   ├── main.ts          # API bootstrap and optional clustering
│   │   └── seed.ts          # Demo users, drivers, territories and shipments
│   ├── test/
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/     # Auth, map, charts, navigation and visual assets
    │   ├── context/        # Fleet state, authentication and role workspaces
    │   ├── data/           # Local demo fleet and shipments
    │   ├── hooks/          # Socket.IO subscriptions
    │   ├── pages/          # Manager, driver and customer workspaces
    │   ├── services/       # REST API client
    │   ├── types/          # Frontend and API models
    │   ├── utils/          # GeoJSON mapping and geofence helpers
    │   ├── App.css
    │   ├── App.tsx
    │   └── index.css
    ├── .env.example
    └── package.json
```

Each application has its own `package.json` and lockfile; there is no root npm workspace.

## Local setup

Prerequisites: Node.js, npm, and a running MongoDB instance.

### 1. Configure and start the backend

From `backend/`, copy `.env.example` to `.env`. Configure `MONGO_URI` and replace the example `JWT_SECRET` with a private development secret. `PORT` defaults to `5000`; set `ENABLE_CLUSTERING=true` only when you want the optional worker cluster.

```bash
cd backend
npm install
npm run seed
npm run start:dev
```

`npm run seed` builds the backend and upserts the sample users, drivers, territories, and shipments into the configured MongoDB database.

### 2. Configure and start the frontend

In another terminal, copy `frontend/.env.example` to `frontend/.env` if you need to override the local service URLs:

```dotenv
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Then run:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The frontend can use local demo data if the backend is not reachable; live login, persistence, geospatial assignment, and analytics require the configured backend and MongoDB.

## Useful commands

| Application | Command | Purpose |
| --- | --- | --- |
| Backend | `npm run start:dev` | Start NestJS in watch mode |
| Backend | `npm run seed` | Build and seed demo data |
| Backend | `npm run build` | Compile the backend |
| Backend | `npm test` | Run unit tests |
| Backend | `npm run test:e2e` | Run end-to-end tests |
| Backend | `npm run lint` | Lint backend source and tests |
| Frontend | `npm run dev` | Start the Vite development server |
| Frontend | `npm run build` | Type-check and create a production build |
| Frontend | `npm run lint` | Lint frontend source |
| Frontend | `npm run preview` | Preview a production build |
