# QuickBite Frontend Design System

## 1. Visual Direction
QuickBite is a youthful, confident single-restaurant fast-casual ordering brand for Gen Z and young urban customers. It avoids generic SaaS card templates and marketplace clutter in favor of bold editorial typography, warm cream paper surfaces, punchy tomato-orange calls to action, butter-yellow promotional accents, and studio food photography.

## 2. Color Tokens
Defined in `src/styles.css` under `:root`:

| Token | Hex | Role |
|---|---|---|
| `--ink` | `#201914` | Primary typography, dark showcase blocks, footer, high-contrast outlines |
| `--cream` | `#F4E9D8` | Primary page canvas |
| `--tomato` | `#E34F2D` | Primary brand/CTA accent |
| `--butter` | `#FFD36B` | Promotional ticker, highlight tags, secondary accent |
| `--paper` | `#FFFCF7` | Product cards, checkout panels, form surfaces |
| `--border` | `#D9CBB7` | Hairline separators and card strokes |
| `--muted` | `#72665B` | Secondary descriptions, metadata, timestamps |
| `--success` | `#216E4E` | Verified payment, delivered, and active availability states |
| `--error` | `#A92323` | Validation errors, failed payment, cancellation actions |

> Electric lime (`#D5F36A`) is retired and excluded from all tokens and components.

## 3. Typography
Three font families loaded via `src/index.html` with system fallbacks:
- **Display (`--font-display`):** `Bebas Neue` — oversized hero statements, section display titles, ticker strips, category labels, condensed brand lockup.
- **Interface (`--font-sans`):** `DM Sans` — navigation, body copy, forms, prices (`font-variant-numeric: tabular-nums`), controls, and status text.
- **Editorial Accent (`--font-serif`):** `DM Serif Display` — selective story headlines, pull-quotes, and italic brand accents (`Our Story`, hero sub-accents).

Responsive `clamp()` scale ensures readable hierarchy from `360px` mobile to `1440px+` desktop.

## 4. Layout, Components & Spacing
- **Header & Navigation:** Sticky single-row header (`#F4E9D8` paper) with `QUICKBITE` lockup, role-aware routes (`Home`, `Menu`, `Our Story`, `My Orders` for Customer; `Overview`, `Paid Orders`, `Menu`, `Categories` for Admin; `Deliveries` for Delivery Partner), live Bag drawer trigger with item badge, and profile/sign-out menu. Mobile `<= 768px` collapses cleanly into an accessible navigation drawer with `44px` minimum touch targets.
- **Product Cards (`4:5` portrait):** Crisp `#FFFCF7` paper frame, `1px solid #D9CBB7` border, `4:5` WebP food photograph (`object-fit: cover`), dish title, concise description, `INR` price, availability tag, Quick-View trigger, and tactile Add / Quantity stepper.
- **Slide-out Cart Drawer + Dedicated Cart Page:** Smooth slide-over drawer (`320–420ms`) backed by `CartService` (storing only `{ foodItemId, quantity }` in `localStorage`) plus `/customer/cart` route.
- **Product Quick-View Modal:** Native `<dialog>` modal displaying large `4:5` photo, full description, availability, quantity stepper, and Add to Bag action.
- **Breakpoints:** Fluid grids using `minmax(min(260px, 100%), 1fr)` and `@container` responsive tables down to `360px` width without horizontal overflow.

## 5. Scrolling & Motion Principles
- **Lenis Smooth Scroll:** Single shared `SmoothScrollService` enabled **only** on public editorial pages (`/`, `/menu`, `/story`), synced to `gsap.ticker` with `ScrollTrigger.update`. Disabled automatically on operational/form routes (`/login`, `/register`, `/customer/cart`, `/customer/checkout`, `/customer/orders/**`, `/admin/**`, `/delivery/**`) and when `prefers-reduced-motion: reduce` is active.
- **GSAP + ScrollTrigger:** Coordinated hero entrance (`600–850ms`), continuous ticker marquee (pauses on hover and disabled under reduced motion), ScrollTrigger section reveals (`450–650ms`), bag badge micro-pop, and status/drawer transitions (`180–360ms`). All animations use GPU-composited `transform` and `opacity` only and clean up via `gsap.context()` on teardown.
- **CSS Micro-interactions:** `120–200ms` button press (`scale(0.97)`), hover states gated behind `@media (hover: hover) and (pointer: fine)` with `cubic-bezier(0.23, 1, 0.32, 1)`.
