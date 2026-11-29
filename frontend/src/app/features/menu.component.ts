import { Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import { gsap } from 'gsap';
import { Category, MenuItem, extractApiError } from '../models';
import { MenuApiService } from '../core/api.services';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { FoodImageService } from '../core/food-image.service';
import { FoodPhotoComponent } from '../shared/food-photo.component';
import { QuantityStepperComponent } from '../shared/quantity-stepper.component';
import { ProductQuickViewComponent } from '../shared/product-quick-view.component';
import { IconComponent } from '../shared/icon.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    FoodPhotoComponent,
    QuantityStepperComponent,
    ProductQuickViewComponent,
    IconComponent
  ],
  template: `
    <section class="page-shell">
      <div class="menu-hero-strip">
        <div>
          <h1 class="section-display">Fresh off the pass</h1>
          <p class="muted-text">Search by dish, filter by category or open any plate for ingredients and stock. Prices in INR.</p>
        </div>

        <div class="menu-strip-actions" *ngIf="auth.user()?.role === 'CUSTOMER' && cart.count() > 0">
          <button type="button" class="button button-tomato" (click)="cart.openDrawer()">
            <qb-icon name="bag" [size]="16" />
            View bag ({{ cart.count() }}) · ₹{{ cart.estimatedSubtotal() | number: '1.2-2' }}
          </button>
        </div>
      </div>

      <div *ngIf="guestPrompt()" class="alert info guest-prompt" role="status">
        <div>
          <strong>Sign in to build your bag.</strong>
          <span> Guests can browse freely. Sign in or register a Customer account to place an order.</span>
        </div>
        <div class="prompt-actions">
          <a class="button button-ink button-sm" routerLink="/login" [queryParams]="{ returnUrl: '/menu' }">Sign in</a>
          <a class="button button-tomato button-sm" routerLink="/register" [queryParams]="{ returnUrl: '/menu' }">Create account</a>
          <button type="button" class="text-button" (click)="guestPrompt.set(false)">Dismiss</button>
        </div>
      </div>

      <div *ngIf="isStaffRole()" class="alert info" role="status">
        <span>Signed in as <strong>{{ auth.user()?.role }}</strong>. Ordering is restricted to Customer accounts.</span>
      </div>

      <div *ngIf="addedToast()" class="alert success" role="status">
        <span><strong>{{ addedToast() }}</strong> added to your bag.</span>
        <button type="button" class="text-button" (click)="cart.openDrawer()">Open bag</button>
      </div>

      <div class="menu-toolbar">
        <div class="category-chips" role="group" aria-label="Filter menu by category">
          <button
            type="button"
            [class.selected]="selectedCategory() === null"
            (click)="chooseCategory(null)"
          >
            Everything
          </button>
          <button
            type="button"
            *ngFor="let category of categories()"
            [class.selected]="selectedCategory() === category.id"
            (click)="chooseCategory(category.id)"
          >
            {{ category.name }}
          </button>
        </div>

        <div class="toolbar-right">
          <div class="dietary-pills" role="group" aria-label="Availability and dietary quick filters">
            <button
              type="button"
              [class.selected]="inStockOnly()"
              (click)="inStockOnly.set(!inStockOnly())"
            >
              In stock only
            </button>
          </div>

          <label class="search-box">
            <qb-icon name="search" [size]="17" />
            <input
              [(ngModel)]="query"
              (ngModelChange)="onSearchInput($event)"
              placeholder="Search burgers, fries, soda…"
              aria-label="Search menu by item name"
            />
            <button
              *ngIf="query"
              type="button"
              class="clear-search"
              (click)="clearSearch()"
              aria-label="Clear search"
            >
              <qb-icon name="close" [size]="15" />
            </button>
          </label>
        </div>
      </div>

      <p *ngIf="error()" class="alert error" role="alert">
        <span>{{ error() }}</span>
        <button type="button" class="text-button" (click)="reloadAll()">Retry</button>
      </p>

      <div *ngIf="loading()" class="menu-grid" aria-label="Loading menu dishes">
        <div class="food-card skeleton-card" *ngFor="let idx of [1, 2, 3, 4]">
          <div class="food-photo-frame ratio-portrait photo-skeleton"></div>
          <div class="food-info">
            <div class="skeleton-line short"></div>
            <div class="skeleton-line"></div>
            <div class="skeleton-line medium"></div>
          </div>
        </div>
      </div>

      <div *ngIf="!loading() && visibleItems().length" class="menu-grid menu-results-grid">
        <article
          class="food-card"
          *ngFor="let item of visibleItems()"
          [class.food-card-in-bag]="cart.quantityFor(item.id) > 0"
        >
          <button
            type="button"
            class="food-card-media-btn"
            (click)="quickViewItem.set(item)"
            [attr.aria-label]="'Open quick view for ' + item.itemName"
          >
            <qb-food-photo
              [itemName]="item.itemName"
              [categoryName]="item.categoryName"
              ratio="4/5"
            />
            <span class="media-category-tag">{{ item.categoryName }}</span>
            <span
              *ngIf="!item.available || item.stockQuantity <= 5"
              class="media-stock-tag"
              [class.stock-out]="!item.available || item.stockQuantity <= 0"
            >
              {{ !item.available || item.stockQuantity <= 0 ? 'Sold out' : 'Only ' + item.stockQuantity + ' left' }}
            </span>
          </button>

          <div class="food-info">
            <div class="food-copy">
              <div class="food-title-row">
                <button type="button" class="dish-title-btn" (click)="quickViewItem.set(item)">
                  <h3>{{ item.itemName }}</h3>
                </button>
                <span class="veg-dot" *ngIf="foodImages.isVegFriendly(item)">V</span>
              </div>
              <p>{{ item.description || 'Freshly prepared to order in our kitchen.' }}</p>
            </div>

            <div class="food-buy">
              <div class="price-block">
                <strong class="tabular-num">₹{{ item.price | number: '1.2-2' }}</strong>
                <span class="stock-subtle" *ngIf="item.available && item.stockQuantity > 0">
                  {{ item.stockQuantity }} left
                </span>
              </div>

              <ng-container *ngIf="auth.user()?.role === 'CUSTOMER'; else nonCustomerAction">
                <ng-container *ngIf="cart.quantityFor(item.id) > 0; else addFirstBtn">
                  <qb-quantity-stepper
                    [value]="cart.quantityFor(item.id)"
                    [min]="0"
                    [max]="item.stockQuantity"
                    [label]="item.itemName"
                    (valueChange)="updateCartQuantity(item, $event)"
                  />
                </ng-container>
                <ng-template #addFirstBtn>
                  <button
                    type="button"
                    class="button button-tomato button-sm"
                    [disabled]="!item.available || item.stockQuantity <= 0"
                    (click)="add(item)"
                  >
                    <qb-icon name="plus" [size]="15" /> Add
                  </button>
                </ng-template>
              </ng-container>

              <ng-template #nonCustomerAction>
                <button
                  *ngIf="!auth.signedIn()"
                  type="button"
                  class="button button-ink button-sm"
                  [disabled]="!item.available || item.stockQuantity <= 0"
                  (click)="add(item)"
                >
                  <qb-icon name="plus" [size]="15" /> Add
                </button>
              </ng-template>
            </div>
          </div>
        </article>
      </div>

      <div *ngIf="!loading() && !error() && !visibleItems().length" class="empty-state">
        <span class="empty-icon" aria-hidden="true"><qb-icon name="search" [size]="26" /></span>
        <h3>Nothing matches that filter</h3>
        <p>Try clearing your search or switching category filters.</p>
        <button
          *ngIf="query || selectedCategory() !== null || inStockOnly()"
          type="button"
          class="button button-ghost"
          (click)="resetFilters()"
        >
          Show full menu
        </button>
      </div>

      <div class="menu-bottom">
        <span>Showing {{ visibleItems().length }} of {{ items().length }} dishes</span>
        <span>All prices in INR · Verified by backend at checkout</span>
      </div>
    </section>

    <qb-product-quick-view
      [item]="quickViewItem()"
      (close)="quickViewItem.set(null)"
      (added)="addedToast.set($event.itemName)"
    />
  `
})
export class MenuComponent implements OnInit, OnDestroy {
  readonly categories = signal<Category[]>([]);
  readonly items = signal<MenuItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly selectedCategory = signal<number | null>(null);
  readonly inStockOnly = signal(false);
  readonly guestPrompt = signal(false);
  readonly addedToast = signal('');
  readonly quickViewItem = signal<MenuItem | null>(null);

  readonly visibleItems = computed(() => {
    const all = this.items();
    return this.inStockOnly()
      ? all.filter(item => item.available && item.stockQuantity > 0)
      : all;
  });

  query = '';
  private readonly search$ = new Subject<string>();
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly api: MenuApiService,
    private readonly route: ActivatedRoute,
    readonly auth: AuthService,
    readonly cart: CartService,
    readonly foodImages: FoodImageService
  ) {}

  ngOnInit(): void {
    const initialCat = Number(this.route.snapshot.queryParamMap.get('categoryId'));
    if (Number.isFinite(initialCat) && initialCat > 0) {
      this.selectedCategory.set(initialCat);
    }

    this.search$
      .pipe(debounceTime(200), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => this.loadItems());

    this.reloadAll();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  reloadAll(): void {
    this.api.categories().subscribe({
      next: value => this.categories.set(value),
      error: err => this.error.set(extractApiError(err, 'Categories could not load.').message)
    });
    this.loadItems();
  }

  chooseCategory(id: number | null): void {
    this.selectedCategory.set(id);
    this.loadItems();
  }

  onSearchInput(value: string): void {
    this.search$.next(value);
  }

  clearSearch(): void {
    this.query = '';
    this.loadItems();
  }

  resetFilters(): void {
    this.query = '';
    this.selectedCategory.set(null);
    this.inStockOnly.set(false);
    this.loadItems();
  }

  add(item: MenuItem): void {
    if (!this.auth.signedIn()) {
      this.guestPrompt.set(true);
      return;
    }
    if (this.auth.user()?.role !== 'CUSTOMER') return;
    this.cart.add(item);
    this.addedToast.set(item.itemName);
  }

  updateCartQuantity(item: MenuItem, nextQty: number): void {
    if (nextQty <= 0) {
      this.cart.remove(item.id);
    } else {
      this.cart.quantity(item.id, nextQty);
    }
  }

  isStaffRole(): boolean {
    const role = this.auth.user()?.role;
    return role === 'RESTAURANT_ADMIN' || role === 'DELIVERY_PARTNER';
  }

  private loadItems(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.items(this.query, this.selectedCategory()).subscribe({
      next: value => {
        this.items.set(value);
        if (!this.query.trim() && this.selectedCategory() === null) {
          this.cart.hydrateFromMenu(value);
        }
        this.loading.set(false);
      },
      error: err => {
        this.error.set(extractApiError(err, 'We could not reach the menu. Check that the kitchen is online.').message);
        this.loading.set(false);
      }
    });
  }
}
