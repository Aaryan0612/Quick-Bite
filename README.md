# QuickBite

Single-restaurant online food ordering and delivery status MVP, following the included SRS v1.1 and `docs/` contracts.

## Current implementation

- Backend API: customer registration/login with BCrypt and JWT, role enforcement, public catalog, Admin catalog CRUD, checkout with server-side prices/stock validation, test payment attempts, customer order history/cancellation, Admin preparation and partner assignment, and Delivery Partner assignment/status flows.
- Database: six Flyway-managed tables, constraints, lookup indexes, one-successful-payment partial unique index, sample categories/items, and optional environment-provisioned Admin/Delivery Partner accounts.
- Frontend: Angular customer, restaurant admin and delivery partner flows are implemented and connected to the API.
- Endpoint/DTO status: see [`backend/API_STATUS.md`](backend/API_STATUS.md).

## Requirements

- Java 17 through 25 for the selected Spring Boot 3.5 line.
- Maven 3.6.3 or later.
- Docker Compose with PostgreSQL 14 or later.
- Node.js 24 and npm for the Angular 21 frontend.

## Local setup

1. Copy `.env.example` to `.env`. Replace `JWT_SECRET` with at least 32 random bytes and set local demo credentials. Demo passwords must be at least 12 characters.
2. From this directory, load configuration and start PostgreSQL:

   ```sh
   set -a
   . ./.env
   set +a
   docker compose up -d postgres
   ```

3. Start the backend in another terminal after loading the same environment:

   ```sh
   cd QuickBite_Agent_Pack
   set -a
   . ./.env
   set +a
   cd backend
   mvn spring-boot:run
   ```

   The API base is `http://localhost:8080/api/v1`. Flyway migrates the schema and seeds the catalog on startup; Hibernate validates the mapped schema.

4. Start the frontend after backend setup:

   ```sh
   cd frontend
   npm install
   npm start
   ```

   The Angular dev server uses `http://localhost:4200`.

## Verification commands

```sh
cd backend && mvn test
cd frontend && npm test
cd frontend && npm run build
```

Do not commit `.env`; `.gitignore` excludes it. Local payment mode defaults to `mock`; the UI may request a deterministic `SUCCESS` or `FAILED` demo result. No real funds or payment credentials are handled.

See `docs/09_RUNBOOK.md` for the demo sequence and `docs/07_ACCEPTANCE_TESTS.md` for the release criteria. Work is not release-ready until the complete browser flow and negative role/payment cases pass.

## Render demo deployment

`render.yaml` defines a free Render Blueprint for the Angular static site, Spring Boot API and PostgreSQL database. The frontend gets the API URL from build-time environment configuration, and the API connects to PostgreSQL over Render's private network.

To create the demo, push the repository to GitHub, open Render's dashboard, choose **New > Blueprint**, and connect `Aaryan0612/Quick-Bite` on `main`. Render will ask for the Admin and Delivery Partner demo passwords; enter unique passwords of at least 12 characters in the dashboard. Do not commit `.env` or enter local database credentials.

This is a temporary demo setup: free Render web services sleep after 15 minutes without traffic, and the free PostgreSQL database expires after 30 days. Render documents that free instances are for testing and hobby projects, not production use. The database is configured to accept only private-network connections.
