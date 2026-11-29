# QuickBite Local Runbook

## 1. Prerequisites

- Git.
- Node.js/npm compatible with the Angular version already in the repo.
- Angular CLI compatible with that repo (use `npx ng` if local CLI is installed).
- JDK 17 or later.
- Maven wrapper (`./mvnw`) preferred; Maven installed if wrapper is absent.
- Docker Desktop or local PostgreSQL 14+.

Do not upgrade framework major versions during the deadline sprint if the repository already builds.

## 2. Environment

Copy `.env.example` to `.env` and set local values. Never commit `.env`.

Backend must read values using environment/config properties. Configure:
- database URL/user/password;
- JWT signing secret and expiration;
- CORS allowed origin (local Angular default `http://localhost:4200`);
- payment provider mode (`mock` default or sandbox);
- demo Admin and Delivery Partner email/password for bootstrap seeding;
- single restaurant display name/contact.

## 3. Start PostgreSQL

From repository root:

```bash
docker compose up -d postgres
docker compose ps
```

Wait for health check to report healthy. If Docker is unavailable, create a PostgreSQL database/user matching `.env` and update `SPRING_DATASOURCE_URL`.

## 4. Start backend

```bash
cd backend
./mvnw spring-boot:run
```

Expected local API base URL: `http://localhost:8080/api/v1`.

Check health endpoint if one is implemented (`/actuator/health` only if Actuator is included); otherwise verify public categories/menu endpoint. Do not add Actuator solely for one check if time is short.

## 5. Start frontend

In another terminal:

```bash
cd frontend
npm install
npm start
```

Expected Angular dev URL: `http://localhost:4200` (confirm actual configured port).

## 6. Demo setup

- Use environment-seeded Restaurant Admin and Delivery Partner credentials. Do not print secrets in README or commit them.
- Register a Customer through the UI.
- Use seeded categories and menu items.
- Payment provider defaults to `mock`; choose success/failure only through the backend-supported mock demo mechanism.

## 7. Demo script

1. Open public menu as Guest; search and category-filter.
2. Register Customer and sign in.
3. Add two food items, change quantity, view cart.
4. Checkout with delivery address.
5. Run mock payment failure once; verify order remains PENDING_PAYMENT and attempt is FAILED.
6. Retry with mock success; verify payment SUCCESS and order PLACED.
7. Sign in as Admin; confirm, prepare, mark READY_FOR_PICKUP and assign Delivery Partner.
8. Sign in as Delivery Partner; mark DISPATCHED then DELIVERED.
9. Sign in as Customer; confirm order history shows DELIVERED.
10. Optional separate order: cancel while PLACED/CONFIRMED and verify CANCELLED. Explain that refund is manual/outside the app.

## 8. Troubleshooting checklist

- Backend database connection failure: verify Postgres health, DB name, port, username/password.
- CORS error: set allowed origin to actual Angular URL; do not use wildcard credentials.
- 401: verify token interceptor, token expiry and backend JWT secret.
- 403: verify role seed/account; do not weaken backend authorization to make UI work.
- Empty menu: verify Flyway migration and idempotent seed routine; inspect active flags.
- Payment mismatch: inspect payment attempt row and provider logs; never manually set order to PLACED from browser.
- Frontend API URL: use environment config; do not hardcode production URL in services.
