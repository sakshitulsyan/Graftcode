# GraftPulse Commerce Mesh — Build with GraftCode (Track 2: PS21)

> **Track 2: Microservices & Distributed Systems — Problem Statement PS21**
> A multi-service application connecting **Frontends to Backends (FE-BE)** and **Backend Services to each other (BE-BE)** using **Graftcode**, completely eliminating manual REST/GraphQL APIs, Express/Fastify controllers, DTOs, and hand-written HTTP client SDKs.

---

## Architecture Overview

GraftPulse models an Edge Hardware & Cloud Infrastructure commerce platform split across **three independent backend microservices** and a **React + TypeScript frontend**:

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                      React + Vite + TypeScript UI                         │
│        Zero fetch() / axios / REST — Imports @graft/* directly            │
│      Configures GraftConfig.host & GraftConfig.setHeaders(Bearer)         │
└───────────┬──────────────────────────┬──────────────────────────┬─────────┘
            │ FE-BE                    │ FE-BE                    │ FE-BE
            ▼                          ▼                          ▼
┌──────────────────────┐   ┌──────────────────────┐   ┌──────────────────────┐
│    AuthService       │   │   CatalogService     │   │  OrdersService &     │
│  (:8080 WS / :8081)  │◄──┤  (:8082 WS / :8083)  │◄──┤  AnalyticsService    │
│                      │   │                      │   │  (:8084 WS / :8085)  │
│ • register()         │   │ • listProducts()     │   │                      │
│ • login()            │   │ • getProduct()       │   │ • placeOrder()       │
│ • verifySession() ◄──┼───┼──────────────────────┼───┼─── BE-BE Auth check  │
│ • getUserById()      │   │ • reserveStock()  ◄──┼───┼─── BE-BE Atomic lock │
│ • listUsers()     ◄──┼───┼──────────────────────┼───┼─── BE-BE Analytics   │
│ • logout()           │   │ • releaseStock()  ◄──┼───┼─── BE-BE Cancel undo │
└──────────────────────┘   └──────────────────────┘   └──────────────────────┘
```

### Why This Solves PS21 Cleanly
1. **Zero Manual API Boilerplate**: Each file in `services/*/index.js` is a plain Node.js class with `static async` methods — no Express, no Fastify, no OpenAPI YAML, no JSON serialization layers.
2. **FE-BE via Typed Grafts**: `frontend/src/graft/config.ts` configures `GraftConfig.host` and propagates auth tokens with `GraftConfig.setHeaders(...)`, then React components call `AuthService.login()`, `CatalogService.listProducts()`, `OrdersService.placeOrder()`, and `AnalyticsService.getAnalyticsSummary()` as local typed functions.
3. **BE-BE Orchestration & Compensation**:
   - `OrdersService.placeOrder()` calls `AuthService.verifySession()` and `CatalogService.reserveStock()` across service boundaries via `@graft/auth-service` and `@graft/catalog-service`, propagating `X-Caller-Service` and `X-Correlation-Id` using `GraftConfig.invokeWithHeaders()`.
   - `OrdersService.updateOrderStatus(..., "CANCELLED")` compensates automatically via `CatalogService.releaseStock()`.
   - `AnalyticsService.getAnalyticsSummary()` aggregates live revenue, inventory value, user counts, and low-stock alerts via parallel BE-BE calls.
4. **Seamless Mode Switching**: Toggle `In-Memory Mode` (`inmemory`) vs `Gateway Mode` (`ws://localhost:808x/ws`) via `GraftConfig.host` with zero business logic rewrites.

---

## Project Structure

```text
graftpulse/
├── .env.example                    # GC_PROJECT_KEY + Gateway WebSocket URLs
├── .gitignore                      # Protects .env and build artifacts
├── docker-compose.yml              # Runs all 3 services on Graftcode Gateway (gg)
├── package.json                    # npm workspaces root
├── services/
│   ├── auth-service/               # Independent Microservice 1 (AuthService)
│   ├── catalog-service/            # Independent Microservice 2 (CatalogService)
│   └── orders-service/             # Independent Microservice 3 (OrdersService & AnalyticsService)
├── packages/                       # Local Graft SDK packages (inmemory + typed GraftConfig)
│   ├── graft-auth-service/         # @graft/auth-service
│   ├── graft-catalog-service/      # @graft/catalog-service
│   └── graft-orders-service/       # @graft/orders-service
├── frontend/                       # React + Vite + TypeScript web dashboard
├── scripts/
│   ├── start-gateways.ps1          # Launches all 3 services on local `gg` instances
│   ├── install-grafts.ps1          # Installs live @graft/* packages from Graftcode Vision
│   └── verify-bebe.mjs             # CLI verification script printing FE-BE & BE-BE traces
└── tests/
    └── microservices.test.mjs      # Automated Node test suite
```

---

## Quick Start (Local Development & Verification)

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Automated Tests & BE-BE Trace Verification
```bash
npm test
npm run verify:bebe
```

### 3. Run the Frontend Dashboard
```bash
npm run dev
```
Open `http://localhost:5173`. Demo accounts are pre-seeded (`maya@graftpulse.dev` as Admin, `alex@graftpulse.dev` and `priya@graftpulse.dev` as Customers — password `graftpulse123`).

---

## Running on Live Graftcode Gateway (`gg`) & `GC_PROJECT_KEY`

1. **Create Project Key**: Sign up at [portal.graftcode.com](https://portal.graftcode.com), create a project, and copy your `GC_PROJECT_KEY`.
2. **Configure `.env`** (never commit `.env`):
   ```bash
   cp .env.example .env
   # Edit .env and paste your GC_PROJECT_KEY
   ```
3. **Install Graftcode Gateway (`gg`)**:
   - Windows (PowerShell):
     ```powershell
     iwr https://grft.dev/get | iex
     ```
   - Linux / macOS:
     ```bash
     curl -fsSL https://grft.dev/get | sh
     ```
4. **Launch All 3 Services on `gg`**:
   ```powershell
   npm run start:gateways
   ```
   Or via Docker Compose:
   ```bash
   docker compose up --build
   ```
5. **Install Auto-Generated Graft Packages from Graftcode Vision**:
   Open the Vision dashboards (`http://localhost:8081`, `http://localhost:8083`, `http://localhost:8085`), copy each generated `https://grft.dev/<gateway-id>` registry URL, and run:
   ```powershell
   .\scripts\install-grafts.ps1 `
     -AuthRegistryUrl "https://grft.dev/<auth-gateway-id>" `
     -CatalogRegistryUrl "https://grft.dev/<catalog-gateway-id>" `
     -OrdersRegistryUrl "https://grft.dev/<orders-gateway-id>"
   ```
6. **Switch `.env` to Gateway Mode**:
   ```env
   GRAFT_MODE=gateway
   VITE_GRAFT_MODE=gateway
   ```
   All FE-BE and BE-BE calls now route over Graftcode's binary Hypertube WebSocket transport (`ws://localhost:8080/ws`, `8082/ws`, `8084/ws`) without changing any application code.

---

## Security Checklist
- `.env` is ignored in `.gitignore` — never commit `GC_PROJECT_KEY` or real credentials.
- All frontend and BE-BE session checks run through `AuthService.verifySession()` and `GraftConfig.setHeaders()`.

---

Built for **#BuildWithGraftCode** — Track 2 (PS21).
