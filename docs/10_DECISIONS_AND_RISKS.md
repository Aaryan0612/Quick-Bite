# QuickBite Decisions, Risks and Deferred Work

## 1. Fixed decisions for this MVP

| Topic | Decision |
|---|---|
| Product scope | One restaurant only |
| Frontend | Angular SPA |
| Backend | Spring Boot modular monolith, Java 17+ |
| Database | PostgreSQL 14+ |
| Persistence | Spring Data JPA/Hibernate + Flyway |
| Auth | Spring Security, JWT, BCrypt |
| Customer signup | Public; creates CUSTOMER only |
| Admin/Delivery signup | Provisioned via environment bootstrap/seed |
| Cart | Transient Angular service/LocalStorage; no cart tables |
| Payment | Test-mode provider; local mock by default if no sandbox config |
| Payment history | Separate PAYMENT_ATTEMPT rows; keep failures |
| Order status | PENDING_PAYMENT, PLACED, CONFIRMED, PREPARING, READY_FOR_PICKUP, DISPATCHED, DELIVERED, CANCELLED |
| Cancellation | Customer may cancel PLACED/CONFIRMED before PREPARING; refund manual/off-app |
| Tracking | Status-based only, no GPS |
| Restaurant profile | App configuration; no RESTAURANT table |
| Inventory | Check current availability and stock quantity at checkout; no automatic reservation/expiry/decrement workflow in this MVP unless owner explicitly approves |

## 2. Deferred / not to build

Multi-restaurant tenancy, automated refunds, live GPS, maps, route optimization, coupons, ratings/reviews, customer chat, SMS/email/push notification service, loyalty/rewards, analytics dashboard, cash on delivery, advanced tax/delivery-fee engine, persistent cart, microservices and cloud deployment automation.

## 3. Key risks and mitigations

| Risk | Mitigation |
|---|---|
| Payment provider unavailable | Default to deterministic mock adapter; keep provider interface so sandbox can be added without changing order logic |
| Payment response repeated | Idempotency key/provider reference; one SUCCESS per order; state transition guarded |
| Frontend/backend contract drift | Freeze `04_API_CONTRACT.md`; frontend consumes only agreed DTOs |
| Agents overwrite same files | File ownership and separate branches/worktrees; Codex lead integrates |
| Demo users missing | Environment-seeded Admin and Delivery Partner; document startup values |
| Too many features before demo | P0 end-to-end path first; no out-of-scope additions |
| State mismatch across diagrams/code | Use canonical enum values in `AGENTS.md`; tests for every allowed/blocked transition |

## 4. Decisions requiring owner approval before changing

- Any new database table or role.
- Any new order/payment status.
- Any payment provider other than the mock/default adapter.
- Any automated refund or inventory reservation/stock decrement policy.
- Any endpoint path or request/response change after frontend work starts.
- Any framework major-version upgrade.
