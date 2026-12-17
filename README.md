# LogiRoute

### A live dispatch control tower for the last mile.

Turn scattered delivery operations into a clear, map-first view of drivers, routes, and delivery progress.

[![NestJS](https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-199900?logo=leaflet&logoColor=white)](https://leafletjs.com/)

> **Project status:** This repository is an early working scaffold. The frontend currently renders sample fleet data on a Leaflet map, and the NestJS backend currently exposes its starter root endpoint. The domain modules exist as placeholders; MongoDB persistence, WebSocket telemetry, clustering, and live frontend-to-backend data are not wired up yet. Architecture sections below describe the intended design, not features already delivered.

## Executive summary

Last-mile delivery is where operational plans meet traffic, delays, and changing conditions. Yet many teams still allocate stops manually, have little visibility once a driver leaves the depot, burn fuel and time on inefficient routes, and only discover performance issues through retrospective reports.

LogiRoute is designed to close that visibility gap with a **live dispatch control tower**: a map-centered workspace for dispatchers to see the fleet, understand route and stop progress, and make better-informed decisions. The current UI establishes the dispatch view; the target system connects it to driver telemetry, geospatial queries, and operational analytics.

| Last-mile bottleneck | LogiRoute direction |
| --- | --- |
| Manual stop allocation | Organize deliveries into ordered route stops and support location-aware dispatch workflows. |
| “Black box” driver visibility | Stream driver location and status updates to the dispatch map. |
| Unoptimized fuel and time burn | Use route and stop context to surface opportunities to improve dispatch decisions. |
| Blind operational reporting | Compute delivery and fleet KPIs from operational data for timely reporting. |

## Architecture & engineering decisions

The choices below reflect the intended operating model: frequent location updates, map-based dispatch, and operational queries over drivers, routes, stops, and delivery outcomes.

### MongoDB over MySQL

| Design choice | Why it fits dispatch workloads |
| --- | --- |
| GeoJSON with `2dsphere` indexes | Store driver and stop positions as GeoJSON and use geospatial operators such as `$near` and `$geoWithin` to find nearby drivers or deliveries within an operating area. |
| Ordered stops embedded in a route | Keep a route’s ordered stop snapshot together so dispatch reads can fetch route context without coordinating multi-table `JOIN`s on frequent location updates. Keep the aggregate bounded and separate independently changing/high-volume records where appropriate. |
| Aggregation pipelines for KPIs | Calculate operational summaries—such as completed stops or route-level delivery totals—close to the stored data with MongoDB aggregation pipelines, instead of transferring large result sets to the application for reduction. |

This favors geospatial access and route-centric reads. It is not a blanket claim that document storage is always faster than relational storage: data shape, update contention, consistency needs, and query patterns should guide aggregate boundaries.

### NestJS over Express.js

NestJS provides the structure for a growing operational backend rather than leaving domain boundaries and cross-cutting concerns to ad hoc middleware:

- **Domain modules:** `DriversModule`, `RoutesModule`, and `AnalyticsModule` separate fleet, route, and reporting responsibilities. These modules are present in the current source tree but are placeholders today.
- **Dependency Injection:** Services and persistence adapters can be composed and tested without binding domain logic to transport or database details.
- **DTO validation:** `class-validator` and DTOs provide a clear boundary for validating driver pings and dispatch commands. The validation pipeline still needs to be configured and applied to endpoints.
- **Real-time integration:** Nest’s gateway model can expose telemetry updates and dispatcher events alongside conventional HTTP routes. A WebSocket gateway is not yet implemented.

### Node.js clustering & real-time flow

The target flow accepts driver location pings, validates them, persists the latest state, and broadcasts relevant updates to subscribed dispatch dashboards. WebSockets provide a low-latency push channel, avoiding repeated dashboard polling.

For multi-core deployments, Node.js clustering can run multiple worker processes so connections and request handling can use more than one CPU core. **WebSockets do not themselves prevent event-loop blocking**, and clustering does not make CPU-heavy work non-blocking: workers can still stall under expensive synchronous tasks. CPU-intensive work should be moved to worker threads or background workers, and multi-process WebSocket deployments need shared state/pub-sub (and suitable connection routing) so clients receive consistent updates. Clustering and this real-time flow are design targets, not currently configured in the repository.

### Frontend architecture

- **Vite + React + TypeScript** provide a fast development loop and typed UI components. `verbatimModuleSyntax` is enabled in the app TypeScript configuration, making type-only imports explicit and keeping emitted module semantics predictable. Framer Motion powers the scroll reveals and interaction animations.
- **Tailwind CSS v4** is integrated through the Vite plugin and imported in the global stylesheet. Utility styling suits a compact, high-density dispatch interface where map, driver status, and route context need to share screen space.
- **React-Leaflet** renders the fleet map, markers, popups, and route polylines. The current screen demonstrates these primitives with local sample driver data; live update subscriptions are not connected.
- **Recharts** visualizes sample driver fuel-efficiency figures. The map and report chart are lazy-loaded to keep the initial frontend bundle smaller.

## System architecture

The diagram shows the **intended** telemetry and dashboard flow. Dashed edges identify integrations that are not wired up yet.

```mermaid
flowchart LR
    Driver["Driver app / GPS<br/>location & status pings"]
    Gateway["NestJS WebSocket Gateway<br/>validate and publish telemetry"]
    Modules["NestJS domain modules<br/>Drivers · Routes · Analytics"]
    Geo["MongoDB geospatial data<br/>GeoJSON · 2dsphere"]
    Agg["MongoDB aggregation pipelines<br/>operational KPIs"]
    UI["React Dispatch Dashboard<br/>Vite · TypeScript · Tailwind v4"]
    Map["React-Leaflet map<br/>markers · stops · polylines"]

    Driver -. "planned: WebSocket telemetry" .-> Gateway
    Gateway -. "planned: domain events" .-> Modules
    Modules -. "planned: persist / query" .-> Geo
    Modules -. "planned: KPI queries" .-> Agg
    Gateway -. "planned: live updates" .-> UI
    Geo -. "planned: route & driver data" .-> UI
    Agg -. "planned: summaries" .-> UI
    UI --> Map
```

The current implementation is smaller: `GET /` returns the NestJS starter response, while the React page renders hard-coded sample data in the map view. The dashed data paths above are the next integration work.

## Core features

### In the current scaffold

- A React dispatch layout with a selectable sample driver.
- A responsive React-Leaflet dispatch map with pulsing driver markers, numbered stops, popups, and a selected route polyline.
- A local GPS simulation toggle, searchable driver roster, nearest-driver order assignment, and interactive stop completion. These update in-memory demo data only.
- Framer Motion scroll/tilt effects, a sample Recharts fuel comparison, and CSV dispatch report export.
- A NestJS application with `DriversModule`, `RoutesModule`, and `AnalyticsModule` module boundaries stubbed in.
- TypeScript configurations, linting, and unit/e2e test runners in the respective applications.

### Target capabilities

- Live driver telemetry and status visibility in the dispatch dashboard.
- Geospatial driver/stop discovery and route-aware dispatch workflows.
- Ordered route stop tracking and delivery progress.
- Aggregation-backed operational KPI reporting.

## Repository structure

```text
LogiRoute/
├── backend/
│   ├── src/
│   │   ├── analytics/
│   │   │   └── analytics.module.ts
│   │   ├── drivers/
│   │   │   └── drivers.module.ts
│   │   ├── routes/
│   │   │   └── routes.module.ts
│   │   ├── app.controller.ts
│   │   ├── app.controller.spec.ts
│   │   ├── app.module.ts
│   │   ├── app.service.ts
│   │   └── main.ts
│   ├── test/
│   │   └── app.e2e-spec.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
└── frontend/
    ├── src/
    │   ├── assets/
    │   ├── components/
    │   │   ├── BrandVisuals.tsx
    │   │   ├── FleetMap.tsx
    │   │   ├── FuelEfficiencyChart.tsx
    │   │   └── TiltMetricCard.tsx
    │   ├── types/
    │   │   └── fleet.ts
    │   ├── App.css
    │   ├── App.tsx
    │   ├── index.css
    │   └── main.tsx
    ├── index.html
    ├── package.json
    ├── tsconfig.app.json
    └── vite.config.ts
```

Each application has its own `package.json` and lockfile; there is no root npm workspace or root-level run script.

## Local setup

### Prerequisites

- Node.js and npm versions compatible with the project dependencies.
- A terminal opened at the repository root.

### 1. Start the backend

```bash
cd backend
npm install
npm run start:dev
```

The NestJS server listens on port `3000` by default. To use another port, set `PORT` in the backend process environment before starting it:

```powershell
# PowerShell
$env:PORT = "3001"
npm run start:dev
```

```bash
# macOS / Linux
PORT=3001 npm run start:dev
```

At this scaffold stage, the backend does not connect to MongoDB, and `GET http://localhost:3000/` returns the starter response. Although Mongoose dependencies are installed, there is no MongoDB connection configuration or database environment variable consumed by the application yet. A `.env` file is not loaded by the current bootstrap.

### 2. Start the frontend

In another terminal, from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The page currently uses mock driver and stop data; it does not call the backend, and no frontend environment variables are required.

### Useful scripts

| Application | Command | Purpose |
| --- | --- | --- |
| Backend | `npm run start:dev` | Start NestJS in watch mode |
| Backend | `npm run build` | Compile the NestJS application |
| Backend | `npm test` | Run unit tests with Vitest |
| Backend | `npm run test:e2e` | Run end-to-end tests |
| Backend | `npm run lint` | Lint backend source and tests |
| Frontend | `npm run dev` | Start the Vite development server |
| Frontend | `npm run build` | Type-check and build the frontend |
| Frontend | `npm run lint` | Lint frontend source |
| Frontend | `npm run preview` | Preview a production build locally |
