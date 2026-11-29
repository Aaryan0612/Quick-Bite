import { Injectable, computed, signal } from '@angular/core';
import { CartLine, CheckoutItemRequest, MenuItem, StoredCartEntry } from '../models';
import { MenuApiService } from './api.services';

const CART_KEY = 'quickbite.cart';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly entriesSignal = signal<StoredCartEntry[]>(this.read());
  private readonly menuByIdSignal = signal<Record<number, MenuItem>>({});
  readonly menuLoaded = signal(false);
  readonly loadingMenu = signal(false);
  readonly menuError = signal('');
  readonly drawerOpen = signal(false);

  readonly entries = this.entriesSignal.asReadonly();

  readonly items = computed<CartLine[]>(() => {
    const lookup = this.menuByIdSignal();
    const result: CartLine[] = [];
    for (const entry of this.entriesSignal()) {
      const item = lookup[entry.foodItemId];
      if (item) {
        result.push({ item, quantity: entry.quantity });
      }
    }
    return result;
  });

  readonly unavailableEntries = computed<StoredCartEntry[]>(() => {
    if (!this.menuLoaded()) return [];
    const lookup = this.menuByIdSignal();
    return this.entriesSignal().filter(entry => {
      const item = lookup[entry.foodItemId];
      return !item || !item.available || item.stockQuantity <= 0;
    });
  });

  readonly count = computed(() =>
    this.entriesSignal().reduce((sum, entry) => sum + entry.quantity, 0)
  );

  readonly estimatedSubtotal = computed(() =>
    this.items().reduce((sum, line) => sum + line.quantity * line.item.price, 0)
  );

  constructor(private readonly menuApi: MenuApiService) {}

  openDrawer(): void {
    this.drawerOpen.set(true);
    if (this.entriesSignal().length > 0 && !this.menuLoaded()) {
      this.loadMenuForCart();
    }
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  toggleDrawer(): void {
    if (this.drawerOpen()) {
      this.closeDrawer();
    } else {
      this.openDrawer();
    }
  }

  hydrateFromMenu(menuItems: MenuItem[]): void {
    const next: Record<number, MenuItem> = { ...this.menuByIdSignal() };
    for (const item of menuItems) {
      next[item.id] = item;
    }
    this.menuByIdSignal.set(next);
    this.menuLoaded.set(true);
    this.menuError.set('');
  }

  loadMenuForCart(): void {
    this.loadingMenu.set(true);
    this.menuError.set('');
    this.menuApi.items().subscribe({
      next: menuItems => {
        const next: Record<number, MenuItem> = {};
        for (const item of menuItems) {
          next[item.id] = item;
        }
        this.menuByIdSignal.set(next);
        this.menuLoaded.set(true);
        this.loadingMenu.set(false);
      },
      error: () => {
        this.menuError.set('Unable to verify current menu prices and availability.');
        this.loadingMenu.set(false);
      }
    });
  }

  quantityFor(foodItemId: number): number {
    return this.entriesSignal().find(e => e.foodItemId === foodItemId)?.quantity ?? 0;
  }

  add(item: MenuItem, amount = 1): void {
    if (!item.available || item.stockQuantity <= 0 || amount <= 0) return;
    this.menuByIdSignal.update(map => ({ ...map, [item.id]: item }));
    const existing = this.entriesSignal().find(e => e.foodItemId === item.id);
    if (existing) {
      const nextQty = Math.min(existing.quantity + amount, item.stockQuantity);
      this.update(
        this.entriesSignal().map(e =>
          e.foodItemId === item.id ? { ...e, quantity: nextQty } : e
        )
      );
    } else {
      const initialQty = Math.min(amount, item.stockQuantity);
      this.update([...this.entriesSignal(), { foodItemId: item.id, quantity: initialQty }]);
    }
  }

  quantity(foodItemId: number, value: number): void {
    const item = this.menuByIdSignal()[foodItemId];
    const maxStock = item ? Math.max(1, item.stockQuantity) : 50;
    const clamped = Math.max(1, Math.min(Math.floor(value || 1), maxStock));
    this.update(
      this.entriesSignal().map(e =>
        e.foodItemId === foodItemId ? { ...e, quantity: clamped } : e
      )
    );
  }

  increment(foodItemId: number): void {
    const current = this.quantityFor(foodItemId);
    this.quantity(foodItemId, current + 1);
  }

  decrement(foodItemId: number): void {
    const current = this.quantityFor(foodItemId);
    if (current <= 1) {
      this.remove(foodItemId);
    } else {
      this.quantity(foodItemId, current - 1);
    }
  }

  remove(foodItemId: number): void {
    this.update(this.entriesSignal().filter(e => e.foodItemId !== foodItemId));
  }

  clear(): void {
    this.update([]);
  }

  toCheckoutItems(): CheckoutItemRequest[] {
    return this.entriesSignal().map(e => ({
      foodItemId: e.foodItemId,
      quantity: e.quantity
    }));
  }

  private update(entries: StoredCartEntry[]): void {
    this.entriesSignal.set(entries);
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(entries));
    } catch {
      /* ignore */
    }
  }

  private read(): StoredCartEntry[] {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      const clean: StoredCartEntry[] = [];
      for (const entry of parsed) {
        if (entry && typeof entry === 'object') {
          const id =
            typeof (entry as { foodItemId?: unknown }).foodItemId === 'number'
              ? (entry as { foodItemId: number }).foodItemId
              : typeof (entry as { item?: { id?: unknown } }).item?.id === 'number'
                ? (entry as { item: { id: number } }).item.id
                : null;
          const qty = (entry as { quantity?: unknown }).quantity;
          if (id && id > 0 && typeof qty === 'number' && qty > 0) {
            clean.push({ foodItemId: id, quantity: Math.floor(qty) });
          }
        }
      }
      return clean;
    } catch {
      return [];
    }
  }
}
