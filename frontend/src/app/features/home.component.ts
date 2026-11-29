import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Category, MenuItem, Restaurant, extractApiError } from '../models';
import { MenuApiService } from '../core/api.services';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { FoodImageService } from '../core/food-image.service';
import { FoodPhotoComponent } from '../shared/food-photo.component';
import { QuantityStepperComponent } from '../shared/quantity-stepper.component';
import { ProductQuickViewComponent } from '../shared/product-quick-view.component';
import { IconComponent } from '../shared/icon.component';

gsap.registerPlugin(ScrollTrigger);

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FoodPhotoComponent,
    QuantityStepperComponent,
    ProductQuickViewComponent,
    IconComponent
  ],
  template: `
    <div #pageRoot>
      <!-- 1. Editorial Hero -->
      <section class="hero-stage">
        <div class="hero-backdrop-card">
          <div class="hero-copy-col">
            <h1 class="display-hero">
              Flame-seared burgers.<br />
              <em class="display-italic">Hot off the pass.</em>
            </h1>
            <p class="hero-subcopy">
              Smashed patties, spiced masala fries, and crisp lime sodas cooked to order from {{ restaurant()?.name || 'QuickBite Kitchen' }}.
            </p>
            <div class="hero-cta-row">
              <a class="button button-tomato" routerLink="/menu">
                Order now <qb-icon name="arrow-right" [size]="16" />
              </a>
              <a class="button button-ink-outline" href="#signature-menu">
                Explore menu
              </a>
            </div>
            <p class="hero-contact-line" *ngIf="restaurant()?.contact">
              <qb-icon name="phone" [size]="14" /> Kitchen desk · {{ restaurant()?.contact }}
            </p>
          </div>

          <div class="hero-media-col">
            <qb-food-photo
              [srcOverride]="foodImages.heroImage.src"
              [altOverride]="foodImages.heroImage.alt"
              ratio="16/9"
              [priority]="true"
            />
          </div>
        </div>
      </section>

      <!-- 2. Promotional Ticker Strip -->
      <div class="ticker-band" aria-label="Kitchen highlights">
        <div class="ticker-track" #tickerTrack>
          <span>Smashed to order</span>
          <span class="ticker-sep" aria-hidden="true">◆</span>
          <span>Hot off the pass</span>
          <span class="ticker-sep" aria-hidden="true">◆</span>
          <span>Spiced masala fries</span>
          <span class="ticker-sep" aria-hidden="true">◆</span>
          <span>Fresh lime soda</span>
          <span class="ticker-sep" aria-hidden="true">◆</span>
          <span>Smashed to order</span>
          <span class="ticker-sep" aria-hidden="true">◆</span>
          <span>Hot off the pass</span>
          <span class="ticker-sep" aria-hidden="true">◆</span>
          <span>Spiced masala fries</span>
          <span class="ticker-sep" aria-hidden="true">◆</span>
          <span>Fresh lime soda</span>
          <span class="ticker-sep" aria-hidden="true">◆</span>
        </div>
      </div>

      <!-- 3. Visual Category Discovery -->
      <section class="home-section reveal-section" *ngIf="categories().length > 0">
        <div class="section-top-row">
          <h2 class="section-display">Pick your craving</h2>
          <a class="link-arrow" routerLink="/menu">
            Full menu <qb-icon name="arrow-right" [size]="15" />
          </a>
        </div>

        <div class="category-visual-grid">
          <button
            type="button"
            class="category-visual-card"
            *ngFor="let cat of categories()"
            (click)="openCategory(cat.id)"
          >
            <div class="category-visual-photo">
              <qb-food-photo
                [srcOverride]="foodImages.forCategory(cat.name).src"
                [altOverride]="foodImages.forCategory(cat.name).alt"
                ratio="4/5"
              />
            </div>
            <div class="category-visual-label">
              <span>{{ cat.name }}</span>
              <qb-icon name="arrow-right" [size]="16" />
            </div>
          </button>
        </div>
      </section>

      <!-- 4. Signature / Bestseller Products (Real API Data) -->
      <section id="signature-menu" class="home-section reveal-section">
        <div class="section-top-row">
          <h2 class="section-display">On the pass tonight</h2>
          <a class="link-arrow" routerLink="/menu">
            Search &amp; filter <qb-icon name="arrow-right" [size]="15" />
          </a>
        </div>

        <div *ngIf="guestPrompt()" class="alert info guest-prompt" role="status">
          <div>
            <strong>Sign in to start your bag.</strong>
            <span> Guests can explore freely. Sign in or create a Customer account to place an order.</span>
          </div>
          <div class="prompt-actions">
            <a class="button button-ink button-sm" routerLink="/login" [queryParams]="{ returnUrl: '/menu' }">Sign in</a>
            <a class="button button-tomato button-sm" routerLink="/register" [queryParams]="{ returnUrl: '/menu' }">Register</a>
            <button type="button" class="text-button" (click)="guestPrompt.set(false)">Dismiss</button>
          </div>
        </div>

        <div *ngIf="addedToast()" class="alert success" role="status">
          <span><strong>{{ addedToast() }}</strong> added to your bag.</span>
          <button type="button" class="text-button" (click)="cart.openDrawer()">Open bag</button>
        </div>

        <p *ngIf="error()" class="alert error" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="text-button" (click)="load()">Retry</button>
        </p>

        <div *ngIf="loading()" class="menu-grid" aria-label="Loading signature dishes">
          <div class="food-card skeleton-card" *ngFor="let i of [1, 2, 3, 4]">
            <div class="food-photo-frame ratio-portrait photo-skeleton"></div>
            <div class="food-info">
              <div class="skeleton-line short"></div>
              <div class="skeleton-line"></div>
            </div>
          </div>
        </div>

        <div *ngIf="!loading() && !error() && items().length === 0" class="empty-state">
          <h3>No dishes available right now</h3>
          <p>Check back soon or contact the kitchen for availability.</p>
        </div>

        <div *ngIf="!loading() && items().length > 0" class="menu-grid">
          <article class="food-card" *ngFor="let item of items()">
            <button
              type="button"
              class="food-card-media-btn"
              (click)="quickViewItem.set(item)"
              [attr.aria-label]="'Inspect ' + item.itemName"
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
                <p>{{ item.description || 'Prepared fresh to order in our kitchen.' }}</p>
              </div>

              <div class="food-buy">
                <div class="price-block">
                  <strong class="tabular-num">₹{{ item.price | number: '1.2-2' }}</strong>
                  <span class="stock-subtle" *ngIf="item.available && item.stockQuantity > 0">
                    {{ item.stockQuantity }} left
                  </span>
                </div>

                <ng-container *ngIf="auth.user()?.role === 'CUSTOMER'; else guestOrStaff">
                  <ng-container *ngIf="cart.quantityFor(item.id) > 0; else addBtn">
                    <qb-quantity-stepper
                      [value]="cart.quantityFor(item.id)"
                      [min]="0"
                      [max]="item.stockQuantity"
                      [label]="item.itemName"
                      (valueChange)="updateCartQuantity(item, $event)"
                    />
                  </ng-container>
                  <ng-template #addBtn>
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

                <ng-template #guestOrStaff>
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
      </section>

      <!-- 5. Editorial Food / Lifestyle Feature -->
      <section class="editorial-feature reveal-section">
        <div class="editorial-photo">
          <qb-food-photo
            [srcOverride]="foodImages.storyFriendsImage.src"
            [altOverride]="foodImages.storyFriendsImage.alt"
            ratio="4/3"
          />
        </div>
        <div class="editorial-copy">
          <h2 class="editorial-serif">
            Cooked when you order, <em class="serif-accent">never sitting under a lamp.</em>
          </h2>
          <p>
            QuickBite runs from a single dedicated kitchen focused on smashed burgers, crisp masala sides, and fresh lime sodas. Every order moves directly from checkout to the pass with real-time status updates.
          </p>
          <a class="button button-ink-outline" routerLink="/story">
            Read our story <qb-icon name="arrow-right" [size]="15" />
          </a>
        </div>
      </section>

      <!-- 6. Our Kitchen Split -->
      <section class="kitchen-band reveal-section">
        <div class="kitchen-band-copy">
          <h2 class="section-display">Honest ingredients.<br />Server-verified totals.</h2>
          <p>
            Every dish reflects live stock in our kitchen. At checkout, the server confirms item availability and calculates your exact total before payment.
          </p>
          <div class="hero-cta-row">
            <a class="button button-butter" routerLink="/menu">Browse full menu</a>
            <a class="button button-ghost-light" routerLink="/story">Our story</a>
          </div>
        </div>
        <div class="kitchen-band-photo">
          <qb-food-photo
            [srcOverride]="foodImages.storySpreadImage.src"
            [altOverride]="foodImages.storySpreadImage.alt"
            ratio="4/3"
          />
        </div>
      </section>

      <!-- 7. Final Ordering CTA -->
      <section class="final-cta-band reveal-section">
        <h2>Ready when your appetite is.</h2>
        <p>Pick your plates, confirm your delivery address and follow every step from kitchen to door.</p>
        <a class="button button-tomato" routerLink="/menu">
          Start ordering <qb-icon name="arrow-right" [size]="16" />
        </a>
      </section>
    </div>

    <qb-product-quick-view
      [item]="quickViewItem()"
      (close)="quickViewItem.set(null)"
      (added)="showAddedFeedback($event)"
    />
  `
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly restaurant = signal<Restaurant | null>(null);
  readonly categories = signal<Category[]>([]);
  readonly items = signal<MenuItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly guestPrompt = signal(false);
  readonly addedToast = signal('');
  readonly quickViewItem = signal<MenuItem | null>(null);

  @ViewChild('pageRoot') pageRootRef?: ElementRef<HTMLElement>;

  private ctx?: gsap.Context;

  constructor(
    private readonly api: MenuApiService,
    readonly auth: AuthService,
    readonly cart: CartService,
    readonly foodImages: FoodImageService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.load();
  }

  ngAfterViewInit(): void {
    const root = this.pageRootRef?.nativeElement;
    if (!root || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    this.ctx = gsap.context(() => {
      gsap.from('.hero-copy-col > *', {
        y: 12,
        duration: 0.48,
        ease: 'power3.out',
        stagger: 0.045,
        clearProps: 'transform'
      });

      gsap.from('.hero-media-col', {
        y: 10,
        scale: 0.985,
        duration: 0.56,
        ease: 'power3.out',
        clearProps: 'transform'
      });

      root.querySelectorAll('.reveal-section').forEach(section => {
        gsap.from(section, {
          y: 14,
          duration: 0.45,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: section,
            start: 'top 92%',
            once: true
          }
        });
      });
    }, root);
  }

  ngOnDestroy(): void {
    this.ctx?.revert();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.restaurant().subscribe({
      next: value => this.restaurant.set(value),
      error: () => {}
    });
    this.api.categories().subscribe({
      next: value => {
        this.categories.set(value);
        queueMicrotask(() => {
          ScrollTrigger.refresh();
          this.animateStagger('.category-visual-card');
        });
      },
      error: err => this.error.set(extractApiError(err, 'Could not load categories.').message)
    });
    this.api.items().subscribe({
      next: value => {
        this.items.set(value);
        this.cart.hydrateFromMenu(value);
        this.loading.set(false);
        queueMicrotask(() => {
          ScrollTrigger.refresh();
          this.animateStagger('.food-card');
        });
      },
      error: err => {
        this.error.set(extractApiError(err, 'We could not reach the menu. Check that the kitchen is online.').message);
        this.loading.set(false);
      }
    });
  }

  openCategory(categoryId: number): void {
    this.router.navigate(['/menu'], { queryParams: { categoryId } });
  }

  add(item: MenuItem): void {
    if (!this.auth.signedIn()) {
      this.guestPrompt.set(true);
      return;
    }
    if (this.auth.user()?.role !== 'CUSTOMER') return;
    this.cart.add(item);
    this.showAddedFeedback(item);
  }

  updateCartQuantity(item: MenuItem, nextQty: number): void {
    if (nextQty <= 0) {
      this.cart.remove(item.id);
    } else {
      this.cart.quantity(item.id, nextQty);
    }
  }

  showAddedFeedback(item: MenuItem): void {
    this.addedToast.set(item.itemName);
  }

  private animateStagger(selector: string): void {
    const root = this.pageRootRef?.nativeElement;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>(selector));
    if (!cards.length) return;

    this.ctx?.add(() => {
      gsap.fromTo(cards,
        { autoAlpha: 0, y: 12 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.38,
          ease: 'power3.out',
          stagger: 0.055,
          clearProps: 'transform,opacity,visibility',
          scrollTrigger: {
            trigger: cards[0],
            start: 'top 90%',
            once: true
          }
        }
      );
    });
  }
}
