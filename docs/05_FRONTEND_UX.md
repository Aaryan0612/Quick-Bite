# QuickBite Angular Frontend Specification

## 1. Visual direction

Build a polished but restrained restaurant-ordering interface. Prioritise clarity and demo reliability over animation. Use a warm food-oriented visual theme, readable typography, consistent spacing, clear status badges and responsive cards. Avoid a generic admin-template appearance on the customer-facing menu.

Required responsive baseline: 360px mobile width and common desktop widths. Use accessible labels, visible focus states, semantic buttons/links, sufficient contrast and useful error messages.

## 2. Public routes

| Route | Page | Access |
|---|---|---|
| `/` | Public menu / restaurant landing | Guest + authenticated |
| `/menu` | Menu search and category filter | Guest + authenticated |
| `/login` | Sign in | Public |
| `/register` | Customer registration | Public |

## 3. Customer routes

| Route | Page |
|---|---|
| `/customer/cart` | Cart with quantity controls and subtotal |
| `/customer/checkout` | Delivery address, final server total, payment action |
| `/customer/orders` | Own order list with status/payment badges |
| `/customer/orders/:id` | Order details, itemised summary, lifecycle status and eligible cancel action |

Customer UX requirements:
- Guest can browse but cannot add items to a cart. Selecting Add to Cart as Guest prompts sign-in/registration. Only authenticated Customers use the cart and checkout.
- Persist cart in LocalStorage through a CartService if useful; clear cart only after a successful placed order. Failed payment should preserve the order and allow retry from order detail.
- Show price from API; display frontend subtotal as estimate only. After checkout, display backend-calculated total.
- Cancellation button appears only for PLACED/CONFIRMED and is revalidated by backend.

## 4. Admin routes

| Route | Page |
|---|---|
| `/admin` | Dashboard summary / shortcuts |
| `/admin/menu` | Item table, create/edit/deactivate |
| `/admin/categories` | Category CRUD |
| `/admin/orders` | Paid order queue and order details |

Admin requirements:
- Admin navigation must not be visible to customers/partners.
- Provide simple forms/modal or dedicated forms for category and item CRUD.
- Paid orders list filters by status.
- Allowed actions: PLACED → CONFIRMED → PREPARING → READY_FOR_PICKUP.
- Assign a partner only after order is READY_FOR_PICKUP. Display the selected partner clearly.
- No bulk operations, analytics or charts required.

## 5. Delivery Partner routes

| Route | Page |
|---|---|
| `/delivery` | Assigned order list |
| `/delivery/orders/:id` | Delivery detail and status controls |

Only assigned orders are returned by the API. Partner can mark DISPATCHED and then DELIVERED, in that order. Do not provide GPS tracking or maps.

## 6. Shared UI components

- Top navigation with role-aware menu and sign-out.
- Food card (name, description, price, availability, category, add-to-cart).
- Category filter chips/select.
- Quantity stepper.
- Order/payment status badge with consistent labels/colours.
- Empty state, loading state, error banner/toast and confirmation dialog.
- Form field validation messages.

## 7. Angular implementation guidance

- Follow the Angular version already present in the repository; do not upgrade major versions during the deadline sprint.
- Prefer standalone components and Angular Router if supported by installed version.
- Use Reactive Forms for login, registration, address, category and item forms.
- Use `AuthService`, `CartService`, `MenuApiService`, `OrderApiService`, `AdminApiService`, `DeliveryApiService` (or a smaller equivalent).
- Use a bearer-token HTTP interceptor and auth/role route guards. Backend authorization remains authoritative.
- Use typed DTO interfaces matching `04_API_CONTRACT.md`.
- Do not invent endpoints, statuses or data fields. Ask the lead agent if a contract is incomplete.
- Keep customer, admin and delivery pages visually consistent but role-specific.
