# QuickBite Database and Domain Model

## 1. Persistent tables

The six persistent tables below follow SRS v1.1. `Cart` and `CartItem` are transient client/application objects. There is no `RESTAURANT` table in the single-restaurant release; restaurant identity/profile is configuration.

### APP_USER

| Column | Type | Rules |
|---|---|---|
| user_id | BIGSERIAL | PK |
| full_name | VARCHAR(120) | NOT NULL |
| email | VARCHAR(180) | NOT NULL, UNIQUE; normalize lowercase |
| phone | VARCHAR(25) | NOT NULL |
| password_hash | VARCHAR(255) | NOT NULL; BCrypt |
| role | VARCHAR(30) | NOT NULL; CUSTOMER / RESTAURANT_ADMIN / DELIVERY_PARTNER |
| active | BOOLEAN | NOT NULL, default true |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

### FOOD_CATEGORY

| Column | Type | Rules |
|---|---|---|
| category_id | BIGSERIAL | PK |
| category_name | VARCHAR(100) | NOT NULL, UNIQUE |
| description | VARCHAR(500) | Nullable |
| active | BOOLEAN | NOT NULL, default true |
| created_at / updated_at | TIMESTAMPTZ | NOT NULL |

### FOOD_ITEM

| Column | Type | Rules |
|---|---|---|
| food_item_id | BIGSERIAL | PK |
| category_id | BIGINT | FK → FOOD_CATEGORY; NOT NULL |
| item_name | VARCHAR(140) | NOT NULL |
| description | VARCHAR(1000) | Nullable |
| price | NUMERIC(10,2) | NOT NULL, CHECK price >= 0 |
| stock_quantity | INTEGER | NOT NULL, CHECK stock_quantity >= 0 |
| is_available | BOOLEAN | NOT NULL, default true |
| active | BOOLEAN | NOT NULL, default true; deactivation is soft, not hard delete |
| created_at / updated_at | TIMESTAMPTZ | NOT NULL |

### FOOD_ORDER

| Column | Type | Rules |
|---|---|---|
| order_id | BIGSERIAL | PK |
| customer_id | BIGINT | FK → APP_USER; NOT NULL |
| delivery_partner_id | BIGINT | FK → APP_USER; NULL until assignment |
| delivery_address | TEXT | NOT NULL |
| order_date | TIMESTAMPTZ | NOT NULL |
| order_status | VARCHAR(32) | NOT NULL; see canonical enum |
| total_amount | NUMERIC(10,2) | NOT NULL, CHECK total_amount >= 0 |

### ORDER_ITEM

| Column | Type | Rules |
|---|---|---|
| order_id | BIGINT | PK part + FK → FOOD_ORDER |
| food_item_id | BIGINT | PK part + FK → FOOD_ITEM |
| quantity | INTEGER | NOT NULL, CHECK quantity > 0 |
| unit_price | NUMERIC(10,2) | NOT NULL, CHECK unit_price >= 0; purchase-time snapshot |

Composite primary key: `(order_id, food_item_id)`. Merge duplicate cart lines for the same food item before creating order items.

### PAYMENT_ATTEMPT

| Column | Type | Rules |
|---|---|---|
| payment_id | BIGSERIAL | PK |
| order_id | BIGINT | FK → FOOD_ORDER; NOT NULL |
| amount | NUMERIC(10,2) | NOT NULL, CHECK amount >= 0 |
| payment_method | VARCHAR(30) | NOT NULL; MVP uses TEST/MOCK or configured provider method |
| transaction_reference | VARCHAR(160) | Nullable until provider returns reference |
| gateway_transaction_id | VARCHAR(160) | Nullable; UNIQUE when present |
| status | VARCHAR(20) | INITIATED / SUCCESS / FAILED |
| payment_date | TIMESTAMPTZ | Created timestamp; set/updated consistently |
| idempotency_key | VARCHAR(100) | UNIQUE; use to avoid duplicate attempt creation where supplied |

Add a PostgreSQL partial unique index allowing at most one `SUCCESS` row per order:

```sql
CREATE UNIQUE INDEX ux_payment_attempt_one_success_per_order
ON payment_attempt(order_id)
WHERE status = 'SUCCESS';
```

## 2. Canonical enums

```text
UserRole:
  CUSTOMER
  RESTAURANT_ADMIN
  DELIVERY_PARTNER

OrderStatus:
  PENDING_PAYMENT
  PLACED
  CONFIRMED
  PREPARING
  READY_FOR_PICKUP
  DISPATCHED
  DELIVERED
  CANCELLED

PaymentStatus:
  INITIATED
  SUCCESS
  FAILED
```

Do not create `PAYMENT_FAILED` or `PICKED_UP` as OrderStatus. Payment failure belongs to PaymentAttempt. Pickup is represented by `DISPATCHED`.

## 3. Relationships and multiplicities

- One Customer places 0..* Orders; each Order belongs to exactly one Customer.
- One FoodCategory contains 0..* FoodItems; each FoodItem has exactly one category.
- One Order contains 1..* OrderItems; each OrderItem belongs to one Order.
- One FoodItem may appear in 0..* OrderItems; each OrderItem references one FoodItem.
- One Order has 0..* PaymentAttempts; each PaymentAttempt belongs to one Order.
- One DeliveryPartner may have 0..* assigned Orders; an Order has 0..1 assigned DeliveryPartner until assignment.

## 4. Persistence and transaction rules

- Checkout: read item/price/availability from DB; calculate total on server; save Order + OrderItems in one DB transaction as PENDING_PAYMENT.
- Payment: save INITIATED attempt before calling provider. Update the attempt with verified result. Do not trust frontend state.
- Success: transition order PENDING_PAYMENT → PLACED once. Enforce one successful attempt per order with both service logic and DB constraint.
- Failure: retain FAILED attempt; leave order PENDING_PAYMENT and permit retry.
- Cancellation: only PLACED or CONFIRMED and before PREPARING; transition to CANCELLED. No in-app automated refund.
- Never hard-delete a FoodItem referenced by an OrderItem; deactivate it instead.
- For this MVP, `stock_quantity` is checked against requested quantity at checkout and is maintained by Admin. Automated reservations/expiry/release and stock deduction workflows are not part of the accepted requirements unless the project owner explicitly approves an extension. Do not silently invent that workflow.

## 5. Indexes and constraints

At minimum:
- unique index on normalized APP_USER.email;
- index FOOD_ITEM(category_id, active, is_available);
- index FOOD_ORDER(customer_id, order_date DESC);
- index FOOD_ORDER(order_status, order_date);
- index FOOD_ORDER(delivery_partner_id, order_status);
- index PAYMENT_ATTEMPT(order_id, payment_date DESC);
- foreign keys and check constraints listed above;
- partial unique successful-payment index.

Use Flyway migration files named `V1__create_core_schema.sql`, `V2__seed_demo_catalog.sql`, etc. Never use `ddl-auto=create` or `update` as the final schema management strategy.
