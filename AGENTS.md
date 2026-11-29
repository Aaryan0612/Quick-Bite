# AGENT RULES — QUICKBITE

These instructions apply to every coding agent working in this repository.

## Product and scope

- Product: **QuickBite — Online Food Ordering & Delivery Management System**.
- Single restaurant only.
- Frontend: Angular + TypeScript.
- Backend: Spring Boot + Java 17 or later.
- Database: PostgreSQL 14 or later.
- Persistence: Spring Data JPA / Hibernate; use versioned Flyway migrations.
- Authentication: Spring Security + JWT; BCrypt password hashing.
- Payment: test-mode provider or local mock adapter only. Never collect real funds in this academic MVP.
- Follow SRS v1.1 and files in `/docs`.

## Fixed domain vocabulary

### Roles
`CUSTOMER`, `RESTAURANT_ADMIN`, `DELIVERY_PARTNER`.

Guest is unauthenticated; it is not a persisted role. Guests may browse/search and register as Customer. Admin and Delivery Partner accounts are provisioned, not publicly self-registered.

### Order status
`PENDING_PAYMENT`, `PLACED`, `CONFIRMED`, `PREPARING`, `READY_FOR_PICKUP`, `DISPATCHED`, `DELIVERED`, `CANCELLED`.

Do not add `PICKED_UP`; pickup is represented by transition to `DISPATCHED`.

### Payment status
`INITIATED`, `SUCCESS`, `FAILED`.

Payment status is separate from order status. A failed attempt leaves the order in `PENDING_PAYMENT`. An order may have multiple attempts, but no more than one may be successful.

## Architecture rules

- Angular must never connect directly to PostgreSQL.
- Backend responsibilities must be separated into controller, service and repository layers.
- Controllers handle HTTP/validation mapping; services enforce business rules; repositories handle persistence.
- DTOs are used at API boundaries. Do not serialize JPA entities directly.
- Use transactions for order creation and order/payment state updates.
- Verify payment outcomes on the server. Never trust a browser-provided `success` flag.
- Process repeated payment results idempotently.
- Enforce ownership/role checks server-side, not only in Angular route guards.

## Database rules

Persistent tables in the MVP:
`APP_USER`, `FOOD_CATEGORY`, `FOOD_ITEM`, `FOOD_ORDER`, `ORDER_ITEM`, `PAYMENT_ATTEMPT`.

`Cart` and `CartItem` are transient browser/application state, not persistent tables in this release. Restaurant profile is configuration, not a restaurant-tenant table.

Use FK constraints, unique email, numeric money columns (`NUMERIC(10,2)`), positive quantity checks, non-negative price/stock checks and indexes for common lookups. Preserve purchase-time `unit_price` in `ORDER_ITEM`.

## UI rules

- Use a clean, responsive interface. Minimum supported layout width: 360 CSS pixels.
- Provide role-specific navigation and clear loading, empty, validation and failure states.
- Never expose admin/delivery operations to customers.
- No fake GPS map, fake ratings, fake reviews, coupons or unsupported screens.

## Do not build

No multi-restaurant marketplace, customer reviews/ratings, coupons/promotions, automated refunds, cash-on-delivery, live GPS tracking, route optimization, chat, push notifications, loyalty points, subscriptions, analytics dashboard or microservices.

## Development discipline

1. Inspect the repository before edits.
2. Read `docs/01` through `docs/07` before implementing.
3. Agree on API paths and DTOs in `docs/04_API_CONTRACT.md`; do not invent a second contract.
4. Keep changes inside assigned file ownership. Backend agent owns `/backend`; frontend agent owns `/frontend`; lead agent owns root integration/config; QA reviewer owns tests/review notes unless assigned otherwise.
5. Do not overwrite another agent's uncommitted changes.
6. Use migrations; do not rely on Hibernate auto-creating production schema. For local development, prefer `ddl-auto=validate` after Flyway runs.
7. Add useful tests for each business rule and role boundary.
8. Run build/tests after meaningful changes. Report exact commands and results.
9. Keep secrets out of source control. Use `.env` locally and `.env.example` as a template.
10. Do not claim a feature works unless you ran it or tested it. List incomplete items honestly.

## Definition of done for every task

- Code compiles.
- Feature matches the API contract and SRS.
- Authorization/ownership is enforced on the backend.
- Relevant positive and negative tests pass.
- No secrets or unrelated dependencies added.
- Agent reports files changed, commands run, test results, and known limitations.
