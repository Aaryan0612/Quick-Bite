# QuickBite Acceptance Tests and Definition of Done

Run these against a fresh database and the integrated browser app. Record PASS/FAIL and the command or screenshot evidence.

## A. Startup and seed data

| ID | Test | Expected result |
|---|---|---|
| AT-01 | Start PostgreSQL, backend and frontend using README commands | All three start without manual code edits |
| AT-02 | Run migrations on empty database | Six required tables and constraints created |
| AT-03 | Run demo seeding twice | No duplicate Admin, Delivery Partner, categories or menu items |
| AT-04 | Open public menu | Restaurant name, active categories and available items appear |

## B. Authentication and authorization

| ID | Test | Expected result |
|---|---|---|
| AT-05 | Register with valid customer details | CUSTOMER created; password stored as hash |
| AT-06 | Register duplicate email | Clear validation/conflict response; no duplicate user |
| AT-07 | Login with valid credentials | JWT and user role returned |
| AT-08 | Login with wrong password | 401; no sensitive detail leaked |
| AT-09 | Customer calls Admin API | 403 |
| AT-10 | Delivery Partner calls Admin API | 403 |
| AT-11 | Customer requests another customer's order ID | 404/403 without leaking record |
| AT-12 | Partner requests an order not assigned to them | 404/403; no status update |

## C. Menu and cart

| ID | Test | Expected result |
|---|---|---|
| AT-13 | Search item by name | Matching active items returned |
| AT-14 | Filter by category | Only matching active items returned |
| AT-15 | Add, update, remove cart item in UI | Cart display and subtotal update |
| AT-16 | Checkout submits manipulated price/total | Backend ignores client price/total and computes from DB |
| AT-17 | Checkout unavailable/deactivated item | 400/409; no pending order created |
| AT-18 | Checkout quantity exceeds stock_quantity | Validation error; no pending order created |

## D. Checkout and payment

| ID | Test | Expected result |
|---|---|---|
| AT-19 | Valid checkout | Order + order items saved atomically as PENDING_PAYMENT with server-calculated total |
| AT-20 | Start payment | INITIATED PaymentAttempt saved before provider call |
| AT-21 | Mock payment SUCCESS | Attempt SUCCESS; order becomes PLACED once |
| AT-22 | Mock payment FAILED | Attempt FAILED; order remains PENDING_PAYMENT |
| AT-23 | Retry after failure | New attempt created for same order; previous FAILED attempt retained |
| AT-24 | Repeat same successful provider result | No second successful attempt and no repeated order transition |
| AT-25 | Provider unavailable | Attempt recorded as FAILED or clearly recoverable according to provider adapter; order remains PENDING_PAYMENT; retry possible |
| AT-26 | UI displays successful payment | Order ID, itemised items, total and payment result shown |

## E. Admin and delivery

| ID | Test | Expected result |
|---|---|---|
| AT-27 | Admin creates/updates/deactivates category/item | Change persists and public menu reflects active state |
| AT-28 | Admin opens paid queue | Only paid PLACED/active workflow orders appear; unpaid order excluded |
| AT-29 | Admin advances PLACED → CONFIRMED → PREPARING → READY_FOR_PICKUP | Allowed transitions persist |
| AT-30 | Admin tries invalid transition | 409/400; state unchanged |
| AT-31 | Admin assigns available partner to READY_FOR_PICKUP order | Assignment saved and visible to that partner |
| AT-32 | Admin assigns partner before READY_FOR_PICKUP | Rejected |
| AT-33 | Partner views assignments | Only own assigned orders appear |
| AT-34 | Partner changes READY_FOR_PICKUP → DISPATCHED → DELIVERED | Both allowed transitions persist |
| AT-35 | Partner tries DELIVERED before DISPATCHED | Rejected |

## F. Cancellation

| ID | Test | Expected result |
|---|---|---|
| AT-36 | Customer cancels PLACED order | Status becomes CANCELLED |
| AT-37 | Customer cancels CONFIRMED order before PREPARING | Status becomes CANCELLED |
| AT-38 | Customer cancels PREPARING/READY/DISPATCHED/DELIVERED order | Rejected; state unchanged |
| AT-39 | Customer attempts to cancel another customer's order | Rejected |
| AT-40 | UI shows cancellation for eligible order only | Button hidden/disabled for ineligible states; backend still enforces rule |

## G. Usability and release gate

- Page usable at 360px width and desktop viewport.
- No unhandled browser console errors in primary journey.
- No unhandled backend stack trace exposed to client.
- Loading/empty/error states visible.
- No secrets committed; `.env` ignored.
- README includes exact start-up, seed credentials configuration and demo path.

**Primary demo path:** Guest browse → register/login → add two items → checkout → mock success → Admin confirms/prepares/ready/assigns partner → Partner dispatches/delivers → Customer sees DELIVERED.

**Required negative demos:** payment failed then retry success; invalid item checkout; eligible cancellation; wrong-role access denied.
