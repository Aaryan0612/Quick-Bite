# QuickBite API Implementation Status

**Base URL:** `http://localhost:8080/api/v1`
**Local payment mode:** deterministic mock (`PAYMENT_PROVIDER_MODE=mock`)

## Implemented contract paths

| Method | Path | Access |
|---|---|---|
| GET | `/public/restaurant` | Public |
| GET | `/public/categories` | Public |
| GET | `/public/menu-items?q=&categoryId=` | Public |
| POST | `/auth/register` | Public; creates CUSTOMER |
| POST | `/auth/login` | Public |
| GET | `/users/me` | Authenticated |
| POST | `/customer/orders` | CUSTOMER |
| POST | `/customer/orders/{orderId}/payment-attempts` | CUSTOMER, owner only |
| GET | `/customer/orders` | CUSTOMER, own orders only |
| GET | `/customer/orders/{orderId}` | CUSTOMER, owner only |
| POST | `/customer/orders/{orderId}/cancel` | CUSTOMER, owner only |
| GET/POST | `/admin/categories` | RESTAURANT_ADMIN |
| PUT/PATCH | `/admin/categories/{id}` and `/admin/categories/{id}/deactivate` | RESTAURANT_ADMIN |
| GET/POST | `/admin/menu-items` | RESTAURANT_ADMIN |
| PUT/PATCH | `/admin/menu-items/{id}` and `/admin/menu-items/{id}/deactivate` | RESTAURANT_ADMIN |
| GET | `/admin/orders?status=PLACED` | RESTAURANT_ADMIN; successful-payment orders only |
| PATCH | `/admin/orders/{id}/status` | RESTAURANT_ADMIN |
| GET | `/admin/delivery-partners?available=true` | RESTAURANT_ADMIN |
| POST | `/admin/orders/{id}/assignment` | RESTAURANT_ADMIN |
| GET | `/delivery/orders` | DELIVERY_PARTNER; own assignments only |
| PATCH | `/delivery/orders/{id}/status` | DELIVERY_PARTNER; own assignments only |

## DTO examples

Customer registration:

```json
{"fullName":"Asha Patil","email":"asha@example.com","phone":"9876543210","password":"a-strong-demo-password"}
```

Checkout sends no prices or totals:

```json
{"deliveryAddress":"Flat 12, Example Road","items":[{"foodItemId":1,"quantity":2}]}
```

Mock payment request:

```json
{"paymentMethod":"TEST","demoOutcome":"SUCCESS"}
```

Order creation returns an `Order` DTO with `orderId`, `orderStatus`, `totalAmount`, itemized `unitPrice`/`lineTotal`, and `paymentAttempts`. Payment returns `orderId`, `orderStatus`, `paymentAttemptId`, `paymentStatus`, `transactionReference`, and `message`.

## Test/build result

- Maven package build passed. This runs the unit suite as part of `package`.
- Eight focused service unit tests pass in `src/test/java/com/quickbite/order/OrderServiceTest.java`, covering server-priced checkout, stock rejection, payment success/failure state, cancellation cutoff, legal Admin transitions, partner ownership and order ownership.
- Runtime smoke flow passed against a disposable PostgreSQL 18 instance: startup, both Flyway migrations, Hibernate schema validation, catalog, registration/JWT, server-side pricing, failed-payment retry, customer-to-admin 403, Admin status progression/assignment, Partner dispatch/delivery, customer history, and eligible cancellation.
- Maven ran with Homebrew JDK 27; the app runtime smoke used the system JDK 26. The selected Spring Boot 3.5 line officially supports Java 17–25, so use Java 17–25 for supported local use. The smoke result on 26 is observed behavior, not an official compatibility guarantee.
- PostgreSQL emitted a compatibility warning because the installed temporary server was version 18.4 while the managed Flyway version officially tests through PostgreSQL 17. The migrations and runtime flow both passed on 18.4; the documented project baseline remains PostgreSQL 14+.
