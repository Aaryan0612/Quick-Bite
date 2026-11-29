import { Component, ElementRef, HostListener, ViewChild, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { FoodPhotoComponent } from './food-photo.component';
import { QuantityStepperComponent } from './quantity-stepper.component';
import { IconComponent } from './icon.component';

@Component({
  selector: 'qb-cart-drawer',
  standalone: true,
  imports: [CommonModule, RouterLink, FoodPhotoComponent, QuantityStepperComponent, IconComponent],
  template: `
    <div
      *ngIf="cart.drawerOpen()"
      class="drawer-backdrop"
      (click)="onBackdropClick($event)"
    >
      <aside
        #drawerPanel
        class="cart-drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-heading"
        tabindex="-1"
      >
        <div class="drawer-header">
          <div>
            <h2 id="drawer-heading">Your bag ({{ cart.count() }})</h2>
            <p class="muted-text">Server verifies prices &amp; stock at checkout</p>
          </div>
          <button
            type="button"
            class="drawer-close-btn"
            aria-label="Close bag drawer"
            (click)="cart.closeDrawer()"
          >
            <qb-icon name="close" [size]="18" />
          </button>
        </div>

        <div class="drawer-body">
          <p *ngIf="cart.menuError()" class="alert error" role="alert">
            <span>{{ cart.menuError() }}</span>
            <button type="button" class="text-button" (click)="cart.loadMenuForCart()">Retry</button>
          </p>

          <div *ngIf="cart.loadingMenu() && cart.entries().length > 0 && !cart.menuLoaded()" class="loading-state">
            <span class="loader" aria-hidden="true"></span> Checking live menu…
          </div>

          <div *ngIf="cart.entries().length === 0" class="empty-state">
            <span class="empty-icon" aria-hidden="true"><qb-icon name="bag" [size]="26" /></span>
            <h3>Your bag is empty</h3>
            <p>Add burgers, masala fries or chilled lime soda from the menu.</p>
            <button type="button" class="button button-tomato button-sm" (click)="browseMenu()">
              Explore menu
            </button>
          </div>

          <div *ngIf="cart.unavailableEntries().length > 0" class="alert error" role="alert">
            <div>
              <strong>Unavailable items detected</strong>
              <span> Remove unavailable dishes before checkout.</span>
              <div class="unavailable-actions">
                <button
                  type="button"
                  class="button button-ghost button-sm"
                  *ngFor="let entry of cart.unavailableEntries()"
                  (click)="cart.remove(entry.foodItemId)"
                >
                  Remove #{{ entry.foodItemId }}
                </button>
              </div>
            </div>
          </div>

          <div class="drawer-items" *ngIf="cart.items().length > 0">
            <article class="drawer-item" *ngFor="let line of cart.items()">
              <div class="drawer-thumb">
                <qb-food-photo
                  [itemName]="line.item.itemName"
                  [categoryName]="line.item.categoryName"
                  ratio="1/1"
                />
              </div>
              <div class="drawer-item-info">
                <div class="drawer-item-top">
                  <strong>{{ line.item.itemName }}</strong>
                  <button
                    type="button"
                    class="icon-trash-btn icon-trash-sm"
                    (click)="cart.remove(line.item.id)"
                    [attr.aria-label]="'Remove ' + line.item.itemName"
                  >
                    <qb-icon name="trash" [size]="14" />
                  </button>
                </div>
                <span class="muted-text tabular-num">₹{{ line.item.price | number: '1.2-2' }} each</span>
                <div class="drawer-item-bottom">
                  <qb-quantity-stepper
                    [value]="line.quantity"
                    [min]="1"
                    [max]="Math.max(1, line.item.stockQuantity)"
                    [label]="line.item.itemName"
                    (valueChange)="cart.quantity(line.item.id, $event)"
                  />
                  <strong class="tabular-num">₹{{ line.quantity * line.item.price | number: '1.2-2' }}</strong>
                </div>
              </div>
            </article>
          </div>
        </div>

        <div class="drawer-footer" *ngIf="cart.items().length > 0">
          <div class="summary-row summary-total">
            <span>Estimated subtotal</span>
            <strong class="tabular-num">₹{{ cart.estimatedSubtotal() | number: '1.2-2' }}</strong>
          </div>
          <div class="drawer-footer-actions">
            <a
              class="button button-ghost button-sm"
              routerLink="/customer/cart"
              (click)="cart.closeDrawer()"
            >
              Full bag
            </a>
            <button
              type="button"
              class="button button-tomato"
              [disabled]="!canCheckout()"
              (click)="goToCheckout()"
            >
              Checkout <qb-icon name="arrow-right" [size]="16" />
            </button>
          </div>
        </div>
      </aside>
    </div>
  `
})
export class CartDrawerComponent {
  protected readonly Math = Math;

  @ViewChild('drawerPanel') drawerRef?: ElementRef<HTMLElement>;

  readonly canCheckout = computed(() => {
    if (this.cart.items().length === 0) return false;
    if (this.cart.unavailableEntries().length > 0) return false;
    return this.cart.items().every(
      line => line.item.available && line.quantity >= 1 && line.quantity <= line.item.stockQuantity
    );
  });

  constructor(
    readonly cart: CartService,
    private readonly router: Router
  ) {
    effect(() => {
      if (this.cart.drawerOpen()) {
        queueMicrotask(() => this.drawerRef?.nativeElement?.focus());
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.cart.drawerOpen()) {
      this.cart.closeDrawer();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cart.closeDrawer();
    }
  }

  browseMenu(): void {
    this.cart.closeDrawer();
    this.router.navigateByUrl('/menu');
  }

  goToCheckout(): void {
    if (!this.canCheckout()) return;
    this.cart.closeDrawer();
    this.router.navigateByUrl('/customer/checkout');
  }
}
