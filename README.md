# LogiRoute

### A live dispatch control tower for last-mile delivery operations

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-logiroute--one.vercel.app-00C7B7?style=for-the-badge&logo=vercel&logoColor=white)](https://logi-route-one.vercel.app/)
[![GitHub Repository](https://img.shields.io/badge/GitHub-Komal--Khurad%2FLogiRoute-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Komal-Khurad/LogiRoute)

> **Live Deployment Note:** The backend API is hosted on Render’s free tier and may take approximately 30 seconds to spin up on an initial cold request if it has been idle.

LogiRoute is a production-grade, role-based logistics operations platform connecting dispatch managers, delivery drivers, and customers in one real-time workspace. It unifies shipment booking, driver eligibility and geofencing, geospatial route dispatch, live location telemetry via Socket.IO, OTP-secured proof of delivery, and operational analytics.

The application is built using a decoupled React 19 + TypeScript (Vite + Tailwind CSS v4) frontend and a NestJS 12 REST & WebSocket backend backed by MongoDB Mongoose with geospatial indexing.

---

## Technology Stack

[![NestJS](https://img.shields.io/badge/NestJS-12.0-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=20232A)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x/7.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.x_Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-1.9-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

---

## Contents

- [Why LogiRoute](#why-logiroute)
- [Product capabilities](#product-capabilities)
- [Workflow overview](#workflow-overview)
- [Architecture](#architecture)
- [Engineering highlights](#engineering-highlights)
- [Technology stack](#technology-stack)
- [Demo access](#demo-access)
- [API overview](#api-overview)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Testing and quality](#testing-and-quality)
- [Repository structure](#repository-structure)
- [Operational notes and limitations](#operational-notes-and-limitations)
- [Potential next steps](#potential-next-steps)

## Why LogiRoute

Last-mile delivery involves several people and moving parts. Dispatch teams need to allocate work, drivers need clear stop and delivery information, and customers need visibility into their shipments. When these activities are disconnected, coordinating deliveries and understanding field operations becomes harder.

LogiRoute models this workflow in one application:

- **Dispatch managers** get a fleet and shipment overview with tools for monitoring and assignment.
- **Drivers** get a field-focused workspace for assigned stops, shift status, location updates, and delivery confirmation.
- **Customers and merchants** can book shipments and follow delivery progress and rider locations.

The application is organized around role-specific workflows rather than exposing the same generic dashboard to every user.

## Product capabilities

### Role-based workspaces

| Role                | Workspace            | Capabilities                                                                                                                          |
| ------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Dispatch Manager    | Control Tower        | Monitor fleet and shipments, switch city hubs, inspect driver territories, assign eligible drivers, and review operational analytics. |
| Delivery Driver     | Mobile Field Cockpit | Review assigned stops, update location and shift status, and submit proof of delivery.                                                |
| Customer / Merchant | Live Rider Radar     | Book shipments and follow delivery progress and rider locations.                                                                      |

Authentication uses JWTs and backend role guards. Self-service registration is restricted to customer accounts. The sign-in experience also provides one-click demo entry points for the manager, driver, and customer workspaces.

### Multi-city dispatch and geospatial territories

The dispatch workspace supports four city hubs: **Pune, Mumbai, Bengaluru, and Hyderabad**.

Driver territories are stored as GeoJSON polygons and indexed with MongoDB `2dsphere` indexes. Eligible-driver lookups and shipment assignment use `$geoIntersects` together with city and driver-availability checks. This helps ensure assignment decisions respect configured service territories.

The frontend uses Leaflet to display driver territories and shipment locations on maps.

### Live location and shipment updates

Driver location changes are submitted through an authenticated API endpoint. The backend publishes operational events through Socket.IO:

- `driverLocationUpdated`
- `shipmentStatusUpdated`

Connected frontend clients consume these events so location and shipment changes can appear without relying exclusively on manual page refreshes. The frontend also includes local GPS simulation for demo use.

### Shipment lifecycle and proof of delivery

The application supports the core shipment workflow:

1. A customer or merchant books a shipment.
2. Dispatch operations review shipments and eligible drivers.
3. An eligible driver is assigned to the shipment.
4. The driver works through assigned stops and updates delivery progress.
5. Delivery is confirmed with proof of delivery.

**Demo and live OTP behaviour:** local demo mode supports a four-digit OTP (`1234`) or signature confirmation. The live API requires the shipment's six-digit customer OTP. These are separate flows; use the behaviour appropriate to the mode being demonstrated.

### Operational analytics

The manager workspace includes analytics for:

- Fleet fuel efficiency
- Shipment fulfilment
- On-time SLA performance
- Daily fuel comparisons

These metrics are calculated using MongoDB aggregation pipelines and presented through frontend charts.

### Demo-friendly frontend

The frontend can use local demo data when the API is unavailable. This makes the interface explorable without first starting the backend. Live authentication, persistence, geospatial assignment, and backend-driven analytics require the API and MongoDB to be configured and running.

## Workflow overview

```mermaid
flowchart TD
    A["Customer / Merchant books shipment"] --> B["Shipment is available to dispatch"]
    B --> C["Dispatch checks city, availability and driver territory"]
    C --> D["Eligible driver is assigned"]
    D --> E["Driver receives assigned stop"]
    E --> F["Driver sends location and status updates"]
    F --> G["Backend publishes Socket.IO events"]
    G --> H["Connected workspaces receive live updates"]
    E --> I["Driver submits proof of delivery"]
    I --> J["Shipment status is updated"]
    J --> K["Manager analytics reflect operational data"]
```

## Architecture

LogiRoute uses a frontend/backend architecture. The browser communicates with the NestJS API over HTTP for application operations. The API persists data in MongoDB and publishes live operational events through Socket.IO.

```mermaid
flowchart LR
    subgraph Client["Frontend — React + TypeScript"]
        UI["Role-based workspaces"]
        Maps["Leaflet maps"]
        Charts["Operational charts"]
        State["Application state and API client"]
        UI --> Maps
        UI --> Charts
        UI --> State
    end

    subgraph Server["Backend — NestJS"]
        API["REST API"]
        Auth["JWT authentication and role guards"]
        Drivers["Driver and territory services"]
        Shipments["Shipment services"]
        Analytics["Analytics services"]
        Gateway["Socket.IO gateway"]
        API --> Auth
        API --> Drivers
        API --> Shipments
        API --> Analytics
        Drivers --> Gateway
        Shipments --> Gateway
    end

    DB[("MongoDB")]
    Client <-->|"HTTP / JSON"| API
    Drivers <--> DB
    Shipments <--> DB
    Analytics --> DB
    Gateway -->|"Live events"| Client
```

### Communication model

| Concern                 | Mechanism          | Purpose                                                            |
| ----------------------- | ------------------ | ------------------------------------------------------------------ |
| Authentication          | REST + JWT         | Sign in, register, and authorize protected operations.             |
| Shipment operations     | REST API           | Book, retrieve, assign, and deliver shipments.                     |
| Driver operations       | REST API           | Retrieve drivers, check eligibility, and submit location updates.  |
| Live updates            | Socket.IO          | Publish driver-location and shipment-status events.                |
| Persistence and queries | MongoDB / Mongoose | Store application data and run geospatial and aggregation queries. |

The backend API uses the `/api` prefix and listens on port `5000` by default. The frontend defaults to `http://localhost:5000/api` for REST and `http://localhost:5000` for Socket.IO.

## Engineering highlights

This project goes beyond basic CRUD screens. The following implementation details are useful starting points when reviewing the codebase.

### Geospatial eligibility checks

- Driver service areas are represented as GeoJSON territory polygons.
- Territory geometry is indexed using MongoDB `2dsphere`.
- Eligible-driver lookups and shipment assignment use `$geoIntersects`.
- City and driver-availability checks are applied alongside the geospatial condition.

Territory validation is performed by the backend, where assignment rules can be enforced consistently rather than relying only on frontend filtering.

### Authentication and authorization

- JWT-based authentication protects API operations.
- Backend role guards enforce role-specific access.
- Public self-service registration is limited to customer accounts.
- Protected endpoints expect a bearer access token.

### Event-driven live updates

- Authenticated driver location updates are handled by the backend.
- Socket.IO publishes `driverLocationUpdated` and `shipmentStatusUpdated`.
- Frontend clients consume these events to update operational views.

### Data-driven analytics

MongoDB aggregation pipelines calculate fleet and shipment metrics, grounding the analytics in application data rather than hard-coded dashboard values.

### Automated verification

The backend test suite includes unit and end-to-end tests using Vitest and MongoDB Memory Server. End-to-end HTTP tests use Supertest. See [Testing and quality](#testing-and-quality) for the documented scenarios.

## Technology stack

| Layer                   | Technologies                             | Responsibility                                                     |
| ----------------------- | ---------------------------------------- | ------------------------------------------------------------------ |
| Frontend                | React, TypeScript, Vite                  | Role-based user experience and application interface.              |
| Maps                    | Leaflet                                  | Map-based display of drivers, territories, and shipments.          |
| Charts                  | Recharts                                 | Fleet and delivery analytics visualizations.                       |
| Backend                 | NestJS, Node.js                          | REST API, business logic, validation, and application modules.     |
| Database                | MongoDB, Mongoose                        | Persistent records, geospatial indexes, and aggregation pipelines. |
| Authentication          | JWT                                      | Authentication and protected API access.                           |
| Real-time communication | Socket.IO                                | Driver-location and shipment-status events.                        |
| Testing                 | Vitest, MongoDB Memory Server, Supertest | Unit and HTTP end-to-end verification.                             |

## Demo access

Explore the role-based workspaces using the sign-in screen's one-click demo access options. Alternatively, seed the backend database and sign in with one of the accounts below.

All seeded accounts use the demo password **`Password123!`**.

| Workspace           | Email                   | Password       |
| ------------------- | ----------------------- | -------------- |
| Dispatch Manager    | `manager@logiroute.io`  | `Password123!` |
| Delivery Driver     | `driver@logiroute.io`   | `Password123!` |
| Customer / Merchant | `customer@logiroute.io` | `Password123!` |

These sample credentials are intended for local demonstration only. Do not use them for a publicly accessible or production deployment.

## API overview

The backend API is prefixed with `/api`. Except for registration and login, endpoints require:

```http
Authorization: Bearer <accessToken>
```

| Area           | Method  | Endpoint                                                  | Purpose                                     |
| -------------- | ------- | --------------------------------------------------------- | ------------------------------------------- |
| Authentication | `POST`  | `/api/auth/register`                                      | Register a customer account.                |
| Authentication | `POST`  | `/api/auth/login`                                         | Authenticate and obtain access credentials. |
| Drivers        | `GET`   | `/api/drivers?city=Pune`                                  | Retrieve drivers for a city.                |
| Drivers        | `GET`   | `/api/drivers/eligible?city=Pune&lng=73.7688&lat=18.5987` | Find eligible drivers for a location.       |
| Drivers        | `PATCH` | `/api/drivers/:id/location`                               | Submit a driver's location update.          |
| Shipments      | `GET`   | `/api/shipments?city=Pune`                                | Retrieve shipments for a city.              |
| Shipments      | `POST`  | `/api/shipments`                                          | Create a shipment.                          |
| Shipments      | `PATCH` | `/api/shipments/:id/assign`                               | Assign a driver to a shipment.              |
| Shipments      | `PATCH` | `/api/shipments/:id/deliver`                              | Complete delivery with proof.               |
| Analytics      | `GET`   | `/api/analytics/summary?city=Pune`                        | Retrieve city-level analytics summary.      |

This is a concise overview of the documented API surface. For request bodies, response schemas, validation rules, and implementation details, refer to the corresponding modules under `backend/src/`.

## Getting started

### Prerequisites

- Node.js and npm
- MongoDB running locally or a reachable MongoDB deployment
- Git

Each application has its own `package.json` and lockfile. There is no root npm workspace, so install dependencies separately in `backend/` and `frontend/`.

### 1. Clone the repository

```bash
git clone https://github.com/Komal-Khurad/LogiRoute.git
cd LogiRoute
```

### 2. Configure and start the backend

From `backend/`, copy the example environment file and configure it:

```bash
cd backend
cp .env.example .env
```

At minimum, configure `MONGO_URI` and replace the example `JWT_SECRET` with a private development secret. The API defaults to port `5000`.

Install dependencies, seed sample data, and start the development server:

```bash
npm install
npm run seed
npm run start:dev
```

The seed command builds the backend and upserts sample users, drivers, territories, and shipments into the configured MongoDB database.

### 3. Configure and start the frontend

Open a second terminal at the repository root:

```bash
cd frontend
cp .env.example .env
```

The frontend defaults to the local backend URLs below. Set these explicitly if your API runs elsewhere:

```dotenv
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Install dependencies and start Vite:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

### 4. Choose how to explore the application

- **Frontend demo mode:** explore the local demo experience when the backend is not reachable.
- **Full-stack mode:** run MongoDB and the backend, seed the database, then run the frontend. Use the seeded credentials to explore backend-connected workflows.

The demo-data mode is useful for exploring the interface, but it is not a live backend session. Live authentication, persistence, geospatial assignment, and backend-driven analytics require the backend and MongoDB.

## Configuration

### Backend

Copy `backend/.env.example` to `backend/.env` and review the available variables there.

| Variable            | Purpose                            | Documented behaviour                                 |
| ------------------- | ---------------------------------- | ---------------------------------------------------- |
| `MONGO_URI`         | MongoDB connection string          | Points to the database used by the backend.          |
| `JWT_SECRET`        | JWT signing secret                 | Replace the example value with a private secret.     |
| `PORT`              | API port                           | Defaults to `5000`.                                  |
| `ENABLE_CLUSTERING` | Optional Node.js worker clustering | Set to `true` to enable the optional worker cluster. |

Use the checked-in `.env.example` as the source of truth for the complete configuration supported by the current code.

### Frontend

| Variable          | Default                     | Purpose                         |
| ----------------- | --------------------------- | ------------------------------- |
| `VITE_API_URL`    | `http://localhost:5000/api` | Base URL for REST API requests. |
| `VITE_SOCKET_URL` | `http://localhost:5000`     | Socket.IO server URL.           |

Only expose values intended for browser use through `VITE_` variables. Never put database credentials, private keys, or server-side secrets in frontend environment variables.

## Testing and quality

The backend repository includes unit and end-to-end tests using Vitest and MongoDB Memory Server. End-to-end HTTP tests use Supertest.

Run the backend tests from `backend/`:

```bash
npm test
npm run test:e2e
```

### Unit tests

The documented unit-test coverage includes:

- **AuthService:** password hashing, JWT signing and verification, and invalid-credential handling.
- **ShipmentsService:** geospatial boundary enforcement with `$geoIntersects`, deterministic stop-sequence incrementing, and proof-of-delivery OTP verification.
- **AnalyticsService:** MongoDB aggregation pipeline behaviour for fleet metrics.

### End-to-end tests

The documented HTTP integration scenarios include:

- **Geospatial integrity:** `2dsphere` index behaviour and `$geoIntersects`-based driver-territory assignment enforcement.
- **Role-based access control:** authorization guards and `403 Forbidden` responses for unauthorized access.
- **Shipment lifecycle:** booking, assignment, delivery, and final analytics aggregation.

### Useful commands

| Application | Command             | Purpose                                   |
| ----------- | ------------------- | ----------------------------------------- |
| Backend     | `npm run start:dev` | Start NestJS in watch mode.               |
| Backend     | `npm run seed`      | Build and seed demo data.                 |
| Backend     | `npm run build`     | Compile the backend.                      |
| Backend     | `npm test`          | Run unit tests.                           |
| Backend     | `npm run test:e2e`  | Run end-to-end tests.                     |
| Backend     | `npm run lint`      | Lint backend source and tests.            |
| Frontend    | `npm run dev`       | Start the Vite development server.        |
| Frontend    | `npm run build`     | Type-check and create a production build. |
| Frontend    | `npm run lint`      | Lint frontend source.                     |
| Frontend    | `npm run preview`   | Preview a production build.               |

## Deployment (Docker & Cloud)

LogiRoute includes ready-to-use configurations for both 1-command local container orchestration via Docker Compose and production cloud deployment on **Vercel** (frontend), **Render** (backend), and **MongoDB Atlas** (database).

### 1. Local Container Orchestration (Docker Compose)

To run MongoDB, the NestJS backend, and the Nginx-served React frontend together locally:

```bash
docker compose up --build
```

- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://localhost:5000/api`
- **MongoDB:** `mongodb://localhost:27017/logiroute`

To stop and remove containers and volumes:

```bash
docker compose down -v
```

---

### 2. Cloud Production Deployment Guide

#### Step A: Database (MongoDB Atlas)

1. Create a free or dedicated cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user and whitelist your production server IPs (or `0.0.0.0/0` for Render/Vercel ephemeral IPs).
3. Copy your standard connection string (e.g. `mongodb+srv://<username>:<password>@cluster.mongodb.net/logiroute?retryWrites=true&w=majority`).

#### Step B: Backend API (Render)

1. Connect your GitHub repository to [Render](https://render.com).
2. Render will automatically detect the root `render.yaml` Blueprint configuration, creating the `logiroute-api` web service.
3. Configure the required environment variables in the Render dashboard:
   - `MONGO_URI`: Your MongoDB Atlas connection string.
   - `JWT_SECRET`: A secure private production secret key.
   - `FRONTEND_URL`: Your Vercel frontend deployment URL (e.g. `https://logiroute.vercel.app`).

#### Step C: Frontend SPA (Vercel)

1. Import your GitHub repository into [Vercel](https://vercel.com).
2. Vercel automatically detects Vite and applies the `frontend/vercel.json` SPA rewrite rules.
3. Configure the environment variables in Vercel project settings:
   - `VITE_API_URL`: Your Render backend REST URL (e.g. `https://logiroute-api.onrender.com/api`).
   - `VITE_SOCKET_URL`: Your Render backend base Socket.IO URL (e.g. `https://logiroute-api.onrender.com`).
4. Deploy! Client-side routing is fully handled via `vercel.json` and `nginx.conf`.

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
    │   ├── components/      # Auth, map, charts, navigation and visual assets
    │   ├── context/         # Fleet state, authentication and role workspaces
    │   ├── data/            # Local demo fleet and shipments
    │   ├── hooks/           # Socket.IO subscriptions
    │   ├── pages/           # Manager, driver and customer workspaces
    │   ├── services/        # REST API client
    │   ├── types/           # Frontend and API models
    │   ├── utils/           # GeoJSON mapping and geofence helpers
    │   ├── App.css
    │   ├── App.tsx
    │   └── index.css
    ├── .env.example
    └── package.json
```

## Operational notes and limitations

- **Local demo versus live API:** local demo data makes the frontend explorable without the backend. Backend persistence, authentication, geospatial assignment, and server-driven analytics require the API and MongoDB.
- **OTP differences:** local demo delivery supports the four-digit OTP `1234` or signature confirmation; the live API requires the shipment's six-digit customer OTP.
- **Socket.IO in clustered deployments:** optional Node.js clustering can be enabled with `ENABLE_CLUSTERING=true`. The current gateway emits events from each process. A multi-worker deployment that needs shared event fan-out should configure a shared Socket.IO adapter.
- **Demo credentials:** seeded accounts are for local demonstration and should not be used in a public or production environment.
- **Environment files:** keep real secrets in local environment files or a secure deployment secret manager. Do not commit populated `.env` files.

## Potential next steps

These are possible future enhancements, not claims about functionality already implemented:

- Add a shared Socket.IO adapter for multi-worker event fan-out.
- Expand API documentation with endpoint schemas and example payloads.
- Add CI automation for frontend and backend lint, build, and test commands.
- Add deployment-specific documentation and environment configuration.
- Add dedicated product screenshots and a short end-to-end workflow recording.

---

## About this project

LogiRoute is a full-stack portfolio project demonstrating practical application engineering across frontend experience, backend domain logic, geospatial data handling, authentication, real-time communication, and automated testing.

**Repository:** [Komal-Khurad/LogiRoute](https://github.com/Komal-Khurad/LogiRoute)

If you are reviewing the project, a useful starting point is the role-based demo experience, followed by the backend `drivers`, `shipments`, `analytics`, and `telemetry` modules to see how the main workflows are implemented.
