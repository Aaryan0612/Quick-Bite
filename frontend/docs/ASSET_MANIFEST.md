# QuickBite Frontend Asset Manifest

All visual assets are local, optimized `.webp` files stored under `src/assets/food/` and resolved centrally by `src/app/core/food-image.service.ts` (`FoodImageService`) because the backend `MenuDtos.MenuItem` DTO does not currently expose an image field.

## 1. Delivered Assets (Generated & Optimized)

| Asset Filename | Ratio / Dimensions | Size | Mapped Dish / Surface |
|---|---|---|---|
| `hero-burger-fries-lime.webp` | 16:9 (`1280×720`) | 79 KB | Home hero spread (right-weighted food with left negative space) |
| `classic-burger.webp` | 4:5 (`720×900`) | 67 KB | `Classic Burger` (seeded item #1) |
| `paneer-burger.webp` | 4:5 (`720×900`) | 85 KB | `Paneer Burger` (seeded item #2) |
| `masala-fries.webp` | 4:5 (`720×900`) | 56 KB | `Masala Fries` (seeded item #3) |
| `fresh-lime-soda.webp` | 4:5 (`720×900`) | 54 KB | `Lime Soda` (seeded item #4) & `Fresh Lime Soda` |
| `double-smash-burger.webp` | 4:5 (`720×900`) | 58 KB | `Double Smash Burger` |
| `crispy-chicken-burger.webp` | 4:5 (`720×900`) | 54 KB | `Crispy Chicken Burger` |
| `veggie-crunch-burger.webp` | 4:5 (`720×900`) | 60 KB | `Veggie Crunch Burger` |
| `loaded-cheese-fries.webp` | 4:5 (`720×900`) | 55 KB | `Loaded Cheese Fries` |
| `story-friends-sharing-food.webp` | 4:3 (`960×720`) | 123 KB | Home editorial & Our Story lifestyle scene |
| `story-kitchen-spread.webp` | 4:3 (`960×720`) | 115 KB | Home Our Kitchen & Our Story overhead spread |

## 2. Category Visual Mapping
Category discovery cards reuse distinct product crops without duplicating files:
- **Burgers:** `double-smash-burger.webp` / `classic-burger.webp`
- **Sides:** `masala-fries.webp` / `loaded-cheese-fries.webp`
- **Drinks:** `fresh-lime-soda.webp`

## 3. Reported Gaps for Codex / Follow-up
1. **Seed catalogue count (4 vs 13+ target):** `backend/src/main/resources/db/migration/V2__seed_demo_catalog.sql` currently seeds 4 items (`Classic Burger`, `Paneer Burger`, `Masala Fries`, `Lime Soda`). The frontend renders strictly from `GET /api/v1/public/menu-items` and never fabricates mock catalog rows. Additional dishes can be added via `Admin -> Menu manager` or a coordinated Flyway seed migration by Codex.
2. **API `imageUrl` field:** `MenuDtos.MenuItem` currently has no image URL/slug property. `FoodImageService` maps by normalized dish name/category slug until an optional field is added to the API contract.
3. **Remaining unseeded product/story photography (image model quota `429 RESOURCE_EXHAUSTED`):** `peri-peri-wedges.webp`, `crispy-onion-rings.webp`, `mint-lemon-cooler.webp`, `cold-coffee.webp`, `chocolate-shake.webp`, `story-kitchen-grill-prep.webp`, `story-chef-finishing-burger.webp`, and `story-fresh-ingredients.webp` could not be generated after the image-generation model hit its quota ceiling (`429`). `FoodImageService` maps matching beverages/sides gracefully to existing distinct food assets (`fresh-lime-soda.webp`, `masala-fries.webp`, `loaded-cheese-fries.webp`) as safe fallbacks until quota resets.
