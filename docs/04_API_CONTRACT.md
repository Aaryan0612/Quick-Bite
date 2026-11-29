# QuickBite REST API Contract

**Base path:** `/api/v1`  
**Content type:** `application/json`  
**Auth:** `Authorization: Bearer <JWT>` for protected endpoints.

The backend is authoritative for role, ownership, price, availability, total, order status and payment outcome. Do not trust those values from the browser.

## 1. Common response/error format

Success responses use a JSON DTO appropriate to the endpoint. Errors should use a consistent envelope:

```json
{
  "timestamp": "2026-11-30T10:00:00Z",
  "status": 400,
  "code": "VALIDATION_ERROR",
  "message": "Please correct the highlighted fields.",
  "fieldErrors": {"email": "Email is already registered."},
  "path": "/api/v1/auth/register"
}
```

Use HTTP 400 for validation, 401 unauthenticated, 403 forbidden, 404 missing/not-owned resource (avoid leaking another user's record), 409 invalid state/conflict, and 500 for unexpected server errors.

## 2. Public and authentication endpoints

| Method + endpoint | Access | Purpose |
|---|---|---|
| GET `/public/restaurant` | Public | Return configured single restaurant name/contact display data |
| GET `/public/categories` | Public | Active categories |
| GET `/public/menu-items` | Public | Active/available items; optional `q`, `categoryId` query parameters |
| POST `/auth/register` | Public | Create CUSTOMER only |
| POST `/auth/login` | Public | Authenticate and issue JWT |
| GET `/users/me` | Authenticated | Return current account profile/role |

Registration request:

```json
{
  "fullName": "Asha Patil",
  "email": "asha@example.com",
  "phone": "9876543210",
  "password": "a-strong-demo-password"
}
```

Login request:

```json
{"email":"asha@example.com","password":"a-strong-demo-password"}
```

Auth response:

```json
{
  "accessToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresInSeconds": 7200,
  "user": {"id": 12, "fullName": "Asha Patil", "email": "asha@example.com", "role": "CUSTOMER"}
}
```

Logout is client-side token removal for stateless JWT MVP; do not pretend that clearing LocalStorage revokes an already-issued token. Protected endpoints must enforce token expiry and role.

## 3. Customer endpoints

| Method + endpoint | Role | Purpose |
|---|---|---|
| POST `/customer/orders` | CUSTOMER | Create PENDING_PAYMENT order after server validation |
| POST `/customer/orders/{orderId}/payment-attempts` | CUSTOMER | Create INITIATED attempt, invoke provider, return verified outcome |
| GET `/customer/orders` | CUSTOMER | List current customer's orders only |
| GET `/customer/orders/{orderId}` | CUSTOMER | Get current customer's order details only |
| POST `/customer/orders/{orderId}/cancel` | CUSTOMER | Cancel only PLACED/CONFIRMED before preparation |

Checkout request (client sends IDs and quantities only; never send authoritative prices/totals):

```json
{
  "deliveryAddress": "Flat 12, Example Road, Navi Mumbai",
  "items": [
    {"foodItemId": 101, "quantity": 2},
    {"foodItemId": 105, "quantity": 1}
  ]
}
```

Checkout response:

```json
{
  "orderId": 501,
  "orderStatus": "PENDING_PAYMENT",
  "currency": "INR",
  "totalAmount": 380.00,
  "items": [
    {"foodItemId": 101, "itemName": "Classic Burger", "quantity": 2, "unitPrice": 150.00, "lineTotal": 300.00},
    {"foodItemId": 105, "itemName": "Fries", "quantity": 1, "unitPrice": 80.00, "lineTotal": 80.00}
  ]
}
```

Start payment request:

```json
{"paymentMethod":"TEST"}
```

For local mock mode only, allow an optional demo outcome such as `{"paymentMethod":"TEST","demoOutcome":"SUCCESS"}` or `FAILED`. The backend must reject this field when a real sandbox provider is active. Never accept a raw browser field such as `paymentSuccessful: true`.

Payment response:

```json
{
  "orderId": 501,
  "orderStatus": "PLACED",
  "paymentAttemptId": 9001,
  "paymentStatus": "SUCCESS",
  "transactionReference": "MOCK-501-9001",
  "message": "Payment verified. Your order is placed."
}
```

For failure, return `paymentStatus: FAILED` and `orderStatus: PENDING_PAYMENT`; retain the attempt and allow a new POST attempt. Ensure duplicate provider responses are idempotent.

Cancellation request may be an empty POST body or `{}`. Response returns the updated order with `orderStatus: CANCELLED` and a note that any refund is handled manually outside the app.

## 4. Admin endpoints

All require `RESTAURANT_ADMIN`.

| Method + endpoint | Purpose |
|---|---|
| GET `/admin/categories` | List categories, including inactive if requested |
| POST `/admin/categories` | Create category |
| PUT `/admin/categories/{id}` | Update category |
| PATCH `/admin/categories/{id}/deactivate` | Deactivate category |
| GET `/admin/menu-items` | List menu items |
| POST `/admin/menu-items` | Create food item |
| PUT `/admin/menu-items/{id}` | Update item |
| PATCH `/admin/menu-items/{id}/deactivate` | Deactivate item |
| GET `/admin/orders?status=PLACED` | Paid order queue/filter |
| PATCH `/admin/orders/{id}/status` | Only allowed restaurant transitions: CONFIRMED, PREPARING, READY_FOR_PICKUP |
| GET `/admin/delivery-partners?available=true` | List eligible provisioned partners |
| POST `/admin/orders/{id}/assignment` | Assign one partner to a READY_FOR_PICKUP order |

Menu item request:

```json
{
  "categoryId": 3,
  "itemName": "Classic Burger",
  "description": "Grilled patty with lettuce and sauce",
  "price": 150.00,
  "stockQuantity": 20,
  "isAvailable": true
}
```

Status request:

```json
{"status":"CONFIRMED"}
```

Assignment request:

```json
{"deliveryPartnerId": 22}
```

For this MVP, a partner is considered available when the account is active and has no other non-terminal assigned order in READY_FOR_PICKUP or DISPATCHED. This is a simple academic assignment rule, not an automated dispatch algorithm.

## 5. Delivery endpoints

All require `DELIVERY_PARTNER`.

| Method + endpoint | Purpose |
|---|---|
| GET `/delivery/orders` | Return only orders assigned to current partner |
| PATCH `/delivery/orders/{id}/status` | Partner updates only own assigned order to DISPATCHED or DELIVERED |

Request examples:

```json
{"status":"DISPATCHED"}
```

```json
{"status":"DELIVERED"}
```

Backend must check assignment and current state. DISPATCHED can only follow READY_FOR_PICKUP; DELIVERED can only follow DISPATCHED.

## 6. Data transfer rules

- Use DTOs; do not expose passwordHash or persistence internals.
- Return money as JSON numbers with two decimal places and currency `INR`.
- Timestamps should be ISO-8601 with timezone.
- Use stable enum strings exactly as documented.
- List endpoints should sort newest orders first unless a different sort is required.
- The API must not reveal other customers' orders or unassigned partners' private data.
