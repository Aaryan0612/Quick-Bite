# QuickBite Product Requirements Document (PRD)

**Version:** 1.0  
**Date:** 30 November 2026  
**Product baseline:** QuickBite SRS v1.1  
**Release:** Academic MVP / single-restaurant demonstration

## 1. Product overview

QuickBite is a responsive web application for one restaurant. Customers browse the menu, create a cart, check out, pay through a test-mode payment provider, view their own orders and cancel an eligible order before food preparation begins. Restaurant Admins maintain menu data and process paid orders. Delivery Partners view only their assigned orders and update pickup/delivery progress.

The purpose of this MVP is to demonstrate a complete, working full-stack application and the core Software Engineering requirements. It is not a commercial marketplace or a production payment service.

## 2. Product goals

1. Deliver a working end-to-end food ordering flow.
2. Demonstrate Angular, Spring Boot and PostgreSQL integration.
3. Enforce role-based access and server-side business rules.
4. Model order lifecycle and payment attempts independently.
5. Provide a stable local demonstration with seeded data and a mock payment fallback.
6. Keep the codebase simple enough for the student team to explain and extend.

## 3. Users and permissions

| User | Access | Key capabilities |
|---|---|---|
| Guest | Public pages only | Browse/search menu; register as Customer |
| Customer | Authenticated CUSTOMER | Manage browser cart; checkout; pay; view own order history/status; cancel eligible order |
| Restaurant Admin | Pre-provisioned RESTAURANT_ADMIN | CRUD categories/items; view paid order queue; update restaurant preparation state; assign an available Delivery Partner |
| Delivery Partner | Pre-provisioned DELIVERY_PARTNER | View own assigned orders; mark DISPATCHED after pickup; mark DELIVERED after delivery |
| Payment Gateway | External system | Return test transaction result and reference |

Guest is not a database role. Public registration creates only a CUSTOMER account. Admin and Delivery Partner accounts are created through environment-driven bootstrap/seed configuration.

## 4. MVP scope

### 4.1 Must ship

- Public restaurant menu, categories, item descriptions, prices and availability.
- Search by food item name and filter by category.
- Customer registration, login and logout (client removes JWT on logout).
- BCrypt password hashing and JWT-based authentication.
- Role-specific Angular routes/navigation and backend authorization.
- Cart add/update/remove/clear and subtotal. Cart is transient and may be persisted in browser LocalStorage; the backend never trusts client prices.
- Checkout with delivery address. Backend revalidates item IDs, availability, quantities and current prices; computes total; stores order and order items atomically as `PENDING_PAYMENT`.
- Payment attempt stored as `INITIATED` before provider call. Server verifies provider result, then stores `SUCCESS` or `FAILED`.
- Successful payment changes order to `PLACED`. Failed payment leaves it `PENDING_PAYMENT` and allows retry.
- Customer order list/details/status/payment outcome, restricted to the signed-in customer.
- Admin category/item create, view, update and deactivate.
- Admin paid-order queue and transitions `PLACED → CONFIRMED → PREPARING → READY_FOR_PICKUP`.
- Admin assigns one eligible Delivery Partner to an order in `READY_FOR_PICKUP`.
- Delivery Partner sees only assigned orders and transitions `READY_FOR_PICKUP → DISPATCHED → DELIVERED` (assignment is recorded before pickup).
- Customer cancellation from `PLACED` or `CONFIRMED`, only before preparation starts. Cancelled order is terminal. A paid-order refund is manual and outside the app.
- Seeded menu and environment-provisioned demo Admin/Delivery Partner accounts.
- Readable validation, loading, empty and error states; responsive at 360px viewport width.

### 4.2 Explicitly out of scope

- Multi-restaurant onboarding, restaurant search or restaurant tenancy.
- Real-money payments or storage of card/UPI credentials.
- Automated refunds or refund tracking.
- Cash on delivery.
- Live GPS tracking, maps or route optimization.
- Coupons, discount codes, loyalty, subscription or tips.
- Reviews, ratings, comments or customer chat.
- Push/SMS/email notifications (in-app status is sufficient for MVP).
- Analytics/BI dashboards, delivery fee/tax engine or complex invoice service.
- Public registration for Restaurant Admin or Delivery Partner.
- Persistent cart tables or separate Restaurant table.

## 5. Core user journeys

### Journey A — Browse and register
1. Guest opens public menu.
2. Guest searches by name or filters by category.
3. Guest registers with full name, unique email, contact number and password.
4. System creates a CUSTOMER account and returns a clear outcome.

### Journey B — Checkout and payment
1. Customer signs in and adds available items to cart.
2. Customer changes quantities and sees calculated subtotal.
3. Customer enters delivery address and submits checkout.
4. Backend re-reads each item, current price and stock/availability; it does not accept client-supplied price/total.
5. Backend stores `FOOD_ORDER(PENDING_PAYMENT)` and `ORDER_ITEM` rows in one transaction.
6. Customer starts a payment attempt. Backend stores `PAYMENT_ATTEMPT(INITIATED)` before calling the payment adapter.
7. Backend verifies the result and records `SUCCESS` or `FAILED`.
8. On verified success, backend changes order to `PLACED` exactly once. On failure/unavailability, order stays `PENDING_PAYMENT`; customer can retry.
9. UI displays order reference, itemised summary, total and payment result.

### Journey C — Restaurant and delivery
1. Admin views only paid `PLACED` orders.
2. Admin confirms order, marks it preparing, then ready for pickup.
3. Admin assigns an eligible Delivery Partner to the READY_FOR_PICKUP order.
4. Assigned partner sees the order, marks it DISPATCHED after pickup and DELIVERED after handover.
5. Customer sees updated order status in order history/details.

### Journey D — Cancellation
1. Customer opens an order in PLACED or CONFIRMED state.
2. If preparation has not begun, customer requests cancellation.
3. Backend rechecks current status and ownership, then changes status to CANCELLED.
4. Any refund for an already-paid order is arranged manually outside QuickBite; no refund API or refund state is created.

## 6. Canonical state models

### Order status

`PENDING_PAYMENT → PLACED → CONFIRMED → PREPARING → READY_FOR_PICKUP → DISPATCHED → DELIVERED`

Alternative: `PLACED → CANCELLED` or `CONFIRMED → CANCELLED`, only before `PREPARING` begins.

### Payment attempt status

`INITIATED → SUCCESS` or `INITIATED → FAILED`.

Retries create another PaymentAttempt for the same order. An order may have multiple attempts but no more than one successful attempt. Payment failure does not create an order status named FAILED and does not send an order to Admin.

## 7. Functional requirement mapping

| SRS ID | MVP behaviour | Priority |
|---|---|---|
| FR-01 | Guest/Customer view single restaurant menu, descriptions, prices, availability | Must |
| FR-02 | Search by item name; filter by category | Must |
| FR-03 | Guest registers as Customer; registered users sign in/out | Must |
| FR-04 | Customer manages cart and sees subtotal | Must |
| FR-05 | Checkout address, server-side revalidation/current pricing, pending order | Must |
| FR-06 | Record INITIATED payment attempt before gateway; verify and store outcome; retry | Must |
| FR-07 | Customer views only their own orders, payment outcomes and latest status | Must |
| FR-08 | Admin category/item create, view, update, deactivate | Must |
| FR-09 | Admin views paid queue and updates CONFIRMED/PREPARING/READY_FOR_PICKUP | Must |
| FR-10 | Admin assigns eligible Delivery Partner to READY_FOR_PICKUP order | Must |
| FR-11 | Partner views own assignments; updates DISPATCHED then DELIVERED | Must |
| FR-12 | Show successful checkout confirmation with ID, items, amount and payment result | Must |
| FR-13 | Customer cancels PLACED/CONFIRMED order before preparation; manual refund off-app | Must for SRS compliance; implement if time allows after core flow |

## 8. Non-functional requirements

- Performance: on agreed demo hardware, up to 10 concurrent test users; 95% of ordinary menu/cart/order API requests under 3 seconds excluding provider time.
- Usability: responsive down to 360 CSS pixels; readable labels, clear validation, loading and empty states.
- Security: BCrypt password hashes, JWT bearer auth, backend role checks, customer/order ownership checks, server-side validation, no secrets in client.
- Payments: test credentials only; no card number, CVV or UPI PIN storage; backend verification and idempotent processing.
- Data integrity: order header/items transactionally saved; purchase-time unit price retained; unique email; FK/check constraints; max one successful payment attempt per order.
- Maintainability: controller/service/repository separation; frontend components separated from API services.

## 9. UX acceptance standard

- A first-time evaluator can find the menu and understand how to register.
- A customer can complete checkout using seeded menu data and the mock payment path without manually editing database rows.
- Admin and Delivery Partner have distinct dashboards and cannot access each other's operations.
- Status names displayed in UI match backend enum names, with human-readable labels.
- Every form has client and server validation feedback.
- No empty route, broken image, browser console error or uncaught API exception in the primary demo path.

## 10. Release gate

The build is accepted only when the primary end-to-end demo works:

`Guest browse → Customer register/login → add items → checkout → mock payment success → Admin confirms/prepares/marks ready/assigns partner → Partner dispatches/delivers → Customer sees DELIVERED`.

Also test at least one failed payment retry and one eligible cancellation. See `07_ACCEPTANCE_TESTS.md`.
