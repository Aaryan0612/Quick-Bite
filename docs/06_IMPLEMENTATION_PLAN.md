# QuickBite Implementation Plan — Deadline Sprint

## 1. Execution strategy

Build the smallest complete end-to-end system first. Do not start with decorative UI or optional features. Freeze the API contract before frontend/backend integration.

## 2. Phase order

### Phase 0 — Repository and environment inspection

- Inspect current repository and framework versions.
- Preserve any working code.
- Create `.env.example`, PostgreSQL Compose service and backend/frontend project folders only if missing.
- Confirm exact local commands to build and run.

**Exit gate:** repository layout and actual versions reported; no destructive reset.

### Phase 1 — Contract and database foundation

- Confirm endpoint DTOs in `04_API_CONTRACT.md`.
- Add Flyway migration for six tables, keys, checks, indexes and payment success partial unique index.
- Configure JPA validation and Postgres connection.
- Seed sample categories/items and provision demo Admin/Delivery Partner from environment variables.

**Exit gate:** backend starts, migration passes, seed data is visible in PostgreSQL.

### Phase 2 — Backend core

- Auth registration/login/JWT/BCrypt.
- Role-based security and ownership checks.
- Public categories/menu endpoints.
- Customer order creation with server-side price/stock validation.
- PaymentAttempt INITIATED → verified SUCCESS/FAILED using mock provider by default.
- Customer order list/details/cancel.
- Admin menu CRUD and order transitions/assignment.
- Delivery Partner assigned-order/status endpoints.

**Exit gate:** API tests pass for customer success, payment failure/retry, admin workflow, partner workflow and cancellation.

### Phase 3 — Angular frontend

- App shell, public menu, login/register.
- Cart and checkout.
- Customer order history/details.
- Admin menu/categories and order queue.
- Delivery Partner dashboard.
- Role-aware navigation, guards, interceptor, loading/error/empty states.

**Exit gate:** frontend consumes real backend APIs; no hard-coded mock data in primary flow except display assets.

### Phase 4 — Integration and demo hardening

- Run complete happy path from browser.
- Run failed payment then retry success.
- Run eligible cancellation.
- Test direct API attempts by wrong role and wrong user.
- Fix build/runtime/console errors.
- Prepare seed login credentials, README and presentation demo steps.

**Exit gate:** all P0 acceptance cases pass from a fresh database.

### Phase 5 — Optional polish only if time remains

- Improve typography/spacing/responsive details.
- Add simple receipt/print view if stable.
- Add further negative tests.

Do not start P1 polish while P0 flow is broken.

## 3. Parallel agent ownership

| Agent | Role | Owns | Must not edit |
|---|---|---|---|
| Codex | Lead + backend owner | `/backend/**`, API contract decisions, integration, root build/run config after coordination | `/frontend/**` unless integration fix is approved |
| Antigravity | Frontend owner | `/frontend/**` | `/backend/**`, DB migrations, API contract |
| DeepSeek | QA/reviewer | `/qa/**`, review reports, test case proposals | Core frontend/backend files unless explicitly assigned |

If only one agent is reliable, use Codex as single implementer; use others for review rather than parallel code writing.

## 4. Integration protocol

1. Lead confirms repo state and exact API contract.
2. Backend publishes endpoint DTO examples and confirms API is live.
3. Frontend uses only that contract; if an endpoint is missing, report it to lead rather than inventing it.
4. QA runs the test matrix against the integrated app and reports exact reproduction steps.
5. Lead fixes integration defects and records known limitations.

Use separate branches/worktrees or clear folder ownership. Do not ask multiple agents to edit the same file. Merge frequently and build after each merge.

## 5. Stop-doing list

- Do not introduce microservices.
- Do not add NgRx, Kafka, Redis, Kubernetes, cloud deployment or complex CI/CD.
- Do not add automated refunds, GPS, coupons, review/rating or multi-restaurant functions.
- Do not spend time making a perfect class abstraction before the primary flow runs.
- Do not let agents rewrite project architecture without evidence that the existing approach is broken.
