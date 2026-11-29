import { Component, ElementRef, OnDestroy, OnInit, ViewChild, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Subject, filter, takeUntil } from 'rxjs';
import { gsap } from 'gsap';
import { Restaurant } from './models';
import { MenuApiService } from './core/api.services';
import { AuthService } from './core/auth.service';
import { CartService } from './core/cart.service';
import { SmoothScrollService } from './core/smooth-scroll.service';
import { CartDrawerComponent } from './shared/cart-drawer.component';
import { IconComponent } from './shared/icon.component';

@Component({
  selector: 'qb-root',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, CartDrawerComponent, IconComponent],
  template: `
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <header class="topbar" [class.nav-open]="menuOpen()">
      <div class="topbar-inner">
        <a class="brand" routerLink="/" aria-label="QuickBite home" (click)="closeMenu()">
          <svg class="brand-seal" width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
            <path
              fill="#201914"
              d="M18 2C9.163 2 2 9.163 2 18s7.163 16 16 16 16-7.163 16-16c0-1.08-.107-2.136-.312-3.156a5.2 5.2 0 0 1-6.532-6.532C24.84 7.75 23.08 4.92 21.84 3.46A16.1 16.1 0 0 0 18 2Z"
            />
            <path fill="#FFD36B" d="M10.5 15.2c0-2.75 3.36-4.7 7.5-4.7 3.05 0 5.69 1.07 6.86 2.66-.78 1.02-.92 2.4-.35 3.49H10.5v-1.45Z" />
            <rect x="9.5" y="18" width="17" height="3.1" rx="1.55" fill="#E34F2D" />
            <path fill="#FFFCF7" d="M10.5 22.6h15v1.1c0 1.4-2.1 2.4-7.5 2.4s-7.5-1-7.5-2.4v-1.1Z" />
          </svg>
          <span class="brand-word">
            <span class="brand-quick">quick</span><em class="brand-bite">bite</em><span class="brand-dot" aria-hidden="true"></span>
          </span>
        </a>

        <div class="mobile-controls">
          <button
            *ngIf="auth.user()?.role === 'CUSTOMER'"
            type="button"
            class="cart-link mobile-cart"
            aria-label="Open bag drawer"
            (click)="openCartDrawer()"
          >
            <qb-icon name="bag" [size]="16" />
            <span class="cart-count tabular-num">{{ cart.count() }}</span>
          </button>
          <button
            type="button"
            class="menu-toggle"
            [attr.aria-expanded]="menuOpen()"
            aria-controls="primary-nav"
            aria-label="Toggle navigation menu"
            (click)="menuOpen.set(!menuOpen())"
          >
            <qb-icon [name]="menuOpen() ? 'close' : 'menu'" [size]="20" />
          </button>
        </div>

        <nav id="primary-nav" class="primary-nav" aria-label="Primary navigation">
          <div class="nav-links">
            <ng-container *ngIf="!auth.signedIn() || auth.user()?.role === 'CUSTOMER'">
              <a
                routerLink="/"
                routerLinkActive="active"
                [routerLinkActiveOptions]="{ exact: true }"
                ariaCurrentWhenActive="page"
                (click)="closeMenu()"
              >
                Home
              </a>
              <a
                routerLink="/menu"
                routerLinkActive="active"
                ariaCurrentWhenActive="page"
                (click)="closeMenu()"
              >
                Menu
              </a>
              <a
                routerLink="/story"
                routerLinkActive="active"
                ariaCurrentWhenActive="page"
                (click)="closeMenu()"
              >
                Our Story
              </a>
            </ng-container>

            <a
              *ngIf="auth.user()?.role === 'CUSTOMER'"
              routerLink="/customer/orders"
              routerLinkActive="active"
              ariaCurrentWhenActive="page"
              (click)="closeMenu()"
            >
              My Orders
            </a>

            <ng-container *ngIf="auth.user()?.role === 'RESTAURANT_ADMIN'">
              <a
                routerLink="/admin"
                routerLinkActive="active"
                [routerLinkActiveOptions]="{ exact: true }"
                ariaCurrentWhenActive="page"
                (click)="closeMenu()"
              >
                Overview
              </a>
              <a
                routerLink="/admin/orders"
                routerLinkActive="active"
                ariaCurrentWhenActive="page"
                (click)="closeMenu()"
              >
                Paid Orders
              </a>
              <a
                routerLink="/admin/menu"
                routerLinkActive="active"
                ariaCurrentWhenActive="page"
                (click)="closeMenu()"
              >
                Menu Manager
              </a>
              <a
                routerLink="/admin/categories"
                routerLinkActive="active"
                ariaCurrentWhenActive="page"
                (click)="closeMenu()"
              >
                Categories
              </a>
            </ng-container>

            <a
              *ngIf="auth.user()?.role === 'DELIVERY_PARTNER'"
              routerLink="/delivery"
              routerLinkActive="active"
              ariaCurrentWhenActive="page"
              (click)="closeMenu()"
            >
              Deliveries
            </a>
          </div>

          <div class="top-actions">
            <button
              *ngIf="auth.user()?.role === 'CUSTOMER'"
              type="button"
              class="cart-link desktop-cart"
              (click)="openCartDrawer()"
              aria-label="Open bag drawer"
            >
              <qb-icon name="bag" [size]="16" />
              <span>Bag</span>
              <span #bagBadge class="cart-count tabular-num">{{ cart.count() }}</span>
            </button>

            <div *ngIf="auth.user() as user" class="user-pill">
              <span class="user-name">{{ user.fullName }}</span>
              <span class="role-chip">{{ roleLabel(user.role) }}</span>
            </div>

            <button *ngIf="auth.signedIn()" type="button" class="text-button" (click)="signOut()">
              Sign out
            </button>

            <ng-container *ngIf="!auth.signedIn()">
              <a
                class="login-link"
                routerLink="/login"
                routerLinkActive="active"
                ariaCurrentWhenActive="page"
                (click)="closeMenu()"
              >
                Sign in
              </a>
              <a class="button button-tomato button-sm" routerLink="/register" (click)="closeMenu()">
                Register
              </a>
            </ng-container>
          </div>
        </nav>
      </div>
    </header>

    <main id="main-content" #mainContent><router-outlet /></main>

    <qb-cart-drawer *ngIf="auth.user()?.role === 'CUSTOMER'" />

    <footer class="site-footer">
      <div class="footer-inner">
        <div class="footer-col-brand">
          <span class="footer-wordmark">
            <span class="brand-quick">quick</span><em class="brand-bite">bite</em><span class="brand-dot" aria-hidden="true"></span>
          </span>
          <p>{{ restaurant()?.name || 'QuickBite Kitchen' }} — Fresh off the grill, straight to your door.</p>
          <p class="footer-contact" *ngIf="restaurant()?.contact">Kitchen desk: {{ restaurant()?.contact }}</p>
        </div>

        <div class="footer-links">
          <a routerLink="/">Home</a>
          <a routerLink="/menu">Menu</a>
          <a routerLink="/story">Our Story</a>
          <a *ngIf="auth.user()?.role === 'CUSTOMER'" routerLink="/customer/orders">My Orders</a>
          <a *ngIf="!auth.signedIn()" routerLink="/login">Sign in</a>
        </div>
      </div>
    </footer>
  `
})
export class AppComponent implements OnInit, OnDestroy {
  readonly menuOpen = signal(false);
  readonly restaurant = signal<Restaurant | null>(null);

  @ViewChild('bagBadge') bagBadgeRef?: ElementRef<HTMLElement>;
  @ViewChild('mainContent') mainRef?: ElementRef<HTMLElement>;

  private readonly destroy$ = new Subject<void>();
  private lastBagCount: number | null = null;

  constructor(
    readonly auth: AuthService,
    readonly cart: CartService,
    private readonly menuApi: MenuApiService,
    private readonly router: Router,
    private readonly smoothScroll: SmoothScrollService
  ) {
    effect(() => {
      const count = this.cart.count();
      if (this.lastBagCount !== null && count !== this.lastBagCount) {
        this.pulseBagBadge();
      }
      this.lastBagCount = count;
    });
  }

  ngOnInit(): void {
    this.smoothScroll.syncForRoute(this.router.url);
    this.menuApi.restaurant().subscribe({
      next: value => this.restaurant.set(value),
      error: () => {}
    });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe(event => {
        this.cart.closeDrawer();
        this.smoothScroll.syncForRoute(event.urlAfterRedirects);
        this.smoothScroll.scrollToTop();
        this.animatePageEnter();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.smoothScroll.destroy();
  }

  openCartDrawer(): void {
    this.closeMenu();
    this.cart.openDrawer();
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  roleLabel(role: string): string {
    if (role === 'RESTAURANT_ADMIN') return 'Admin';
    if (role === 'DELIVERY_PARTNER') return 'Partner';
    return 'Customer';
  }

  signOut(): void {
    this.cart.closeDrawer();
    this.auth.logout();
    this.closeMenu();
    this.router.navigateByUrl('/');
  }

  private pulseBagBadge(): void {
    const el = this.bagBadgeRef?.nativeElement;
    if (!el || this.prefersReducedMotion()) return;
    gsap.fromTo(
      el,
      { scale: 1.2 },
      { scale: 1, duration: 0.2, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' }
    );
  }

  private animatePageEnter(): void {
    const el = this.mainRef?.nativeElement;
    if (!el || this.prefersReducedMotion()) return;
    gsap.fromTo(
      el,
      { y: 5, opacity: 0.94 },
      { y: 0, opacity: 1, duration: 0.18, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform,opacity' }
    );
  }

  private prefersReducedMotion(): boolean {
    return (
      typeof window === 'undefined' ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    );
  }
}
