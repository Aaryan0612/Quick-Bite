# QuickBite Technical Architecture

## 1. Architecture decision

Use a **single deployable Spring Boot modular monolith** with a separate Angular SPA and PostgreSQL database. Do not use microservices. The payment provider is accessed through a backend interface/adapter.

```text
Browser
  └── Angular SPA (port 4200)
        └── HTTPS/JSON REST API (/api/v1) with JWT
              └── Spring Boot application (port 8080)
                    ├── Security + JWT
                    ├── Auth / Users
                    ├── Menu / Categories
                    ├── Cart checkout / Orders
                    ├── Payment provider adapter
                    ├── Admin operations
                    ├── Delivery operations
                    └── Spring Data JPA / Hibernate
                          └── PostgreSQL (port 5432)

Spring Boot ── server-to-server HTTPS ── Payment sandbox
           or local deterministic MockPaymentProvider
```

## 2. Backend structure

Prefer feature-oriented packages with explicit controller/service/repository separation. Example:

```text
backend/src/main/java/<base-package>/
  QuickBiteApplication.java
  config/                 # CORS, properties, seed configuration
  security/               # SecurityConfig, JwtService, JwtFilter, UserPrincipal
  common/                 # ApiError, exception handler, validation helpers
  auth/
    controller/ service/ dto/
  user/
    entity/ repository/ service/ dto/
  catalog/
    controller/ service/ repository/ entity/ dto/
  order/
    controller/ service/ repository/ entity/ dto/
  payment/
    controller/ service/ repository/ entity/ provider/ dto/
  admin/
    controller/ service/ dto/
  delivery/
    controller/ service/ dto/
```

A single `OrderService` owns order creation/status/cancellation rules. `PaymentService` owns payment attempts and provider communication. Keep the payment provider behind an interface such as `PaymentProvider`; implement `MockPaymentProvider` first and a sandbox adapter only if real sandbox credentials are available.

Do not create a generic service framework or abstract every class. Keep the academic MVP understandable.

## 3. Frontend structure

```text
frontend/src/app/
  core/
    auth/                 # AuthService, token storage, current user
    guards/               # auth and role guards
    interceptors/          # bearer token, API error handling
    services/              # shared API/config services
  shared/
    components/            # navbar, status badge, loader, empty state
    models/                # API DTO interfaces
  features/
    public-menu/            # menu landing, search, categories, food card
    auth/                   # login, register
    customer/
      cart/ checkout/ orders/ order-detail/
    admin/
      dashboard/ categories/ menu-items/ orders/
    delivery/
      dashboard/ assigned-orders/
  app.routes.ts
```

Use standalone components if that matches the installed Angular version. Use Angular services + Signals/RxJS for state; **do not add NgRx** unless the existing repository already uses it. Use Angular Reactive Forms. Cart can be held in a CartService and optionally persisted in LocalStorage. All displayed prices/totals are recalculated by the backend at checkout.

## 4. Cross-cutting rules

- API prefix: `/api/v1`.
- JSON request and response bodies.
- JWT bearer token for protected endpoints.
- Role checks on every protected backend route.
- A Customer may access only their own orders.
- A Delivery Partner may access/update only orders assigned to their user ID.
- Admin endpoints require `RESTAURANT_ADMIN`.
- Validate request DTOs using Jakarta Bean Validation.
- Use a consistent JSON error envelope; never expose stack traces or secrets.
- Configure CORS for the Angular dev origin via environment/config.
- Persist schema with Flyway SQL migrations; set Hibernate `ddl-auto=validate` after migration.
- Keep all configuration and secrets outside source code.

## 5. Payment adapter

Interface responsibilities:

1. Create/initiate a provider transaction using order ID, attempt ID, amount and currency.
2. Return a provider reference and verified result.
3. Never receive/store raw card number, CVV or UPI PIN.

Default local implementation: `MockPaymentProvider`, configurable via `PAYMENT_PROVIDER=mock`. It must support deterministic success and failure for demo/testing. A request may include `demoOutcome` only when mock mode is enabled; reject/ignore it in sandbox mode. Do not allow the browser to mark a transaction successful.

The service flow is:

- Validate order belongs to current Customer and is `PENDING_PAYMENT`.
- Create and commit PaymentAttempt `INITIATED` before provider invocation.
- Call provider from backend.
- Verify provider result.
- Update attempt to `SUCCESS` or `FAILED`.
- If successful, in a transaction, transition order to `PLACED` once. If a duplicate result arrives, return the already-recorded outcome without creating another success or advancing status again.
- If failure or provider unavailable, retain order as `PENDING_PAYMENT`; allow another attempt.

## 6. Startup and deployment for the deadline

- Local development: PostgreSQL via Docker Compose; run Spring Boot and Angular locally.
- Do not containerize all three layers unless it is already set up and stable.
- Include one command sequence in README for database, backend and frontend.
- Build commands and run commands must be verified by the implementing agent.
