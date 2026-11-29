import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { QuantityStepperComponent } from '../shared/quantity-stepper.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { IconComponent } from '../shared/icon.component';
import { FoodPhotoComponent } from '../shared/food-photo.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    QuantityStepperComponent,
    ConfirmDialogComponent,
    IconComponent,
    FoodPhotoComponent
  ],
  template: `
    <section class="page-shell">
      <div class="page-header">
        <div>
          <h1>Your bag</h1>
          <p class="muted-text">Review dishes and quantities before checking out.</p>
        </div>
        <div class="header-actions" *ngIf="cart.entries().length > 0">
          <button type="button" class="button button-ghost button-sm" (click)="confirmClear.set(true)">
            <qb-icon name="trash" [size]="15" /> Clear bag
          </button>
          <a class="button button-ghost button-sm" routerLink="/menu">Add more dishes</a>
        </div>
      </div>

      <p *ngIf="cart.menuError()" class="alert error" role="alert">
        <span>{{ cart.menuError() }}</span>
        <button type="button" class="text-button" (click)="cart.loadMenuForCart()">Retry</button>
      </p>

      <div *ngIf="cart.loadingMenu() && cart.entries().length > 0 && !cart.menuLoaded()" class="loading-state" role="status">
        <span class="loader" aria-hidden="true"></span> Verifying live menu prices and stock…
      </div>

      <div *ngIf="cart.entries().length === 0" class="empty-state">
        <span class="empty-icon" aria-hidden="true"><qb-icon name="bag" [size]="28" /></span>
        <h3>Your bag is empty</h3>
        <p>Explore the kitchen menu and add something freshly grilled.</p>
        <a class="button button-tomato" routerLink="/menu">Browse menu</a>
      </div>

      <ng-container *ngIf="cart.entries().length > 0 && (cart.menuLoaded() || !cart.loadingMenu())">
        <div *ngIf="cart.unavailableEntries().length > 0" class="alert error" role="alert">
          <div>
            <strong>Some dishes in your bag are no longer available.</strong>
            <span> Remove unavailable items before checking out.</span>
            <div class="unavailable-actions">
              <button
                type="button"
                class="button button-ghost button-sm"
                *ngFor="let entry of cart.unavailableEntries()"
                (click)="cart.remove(entry.foodItemId)"
              >
                Remove item #{{ entry.foodItemId }}
              </button>
            </div>
          </div>
        </div>

        <div class="two-col-layout" *ngIf="cart.items().length > 0">
          <div class="card-stack">
            <article class="panel cart-row" *ngFor="let line of cart.items()">
              <div class="cart-row-identity">
                <div class="cart-thumb">
                  <qb-food-photo
                    [itemName]="line.item.itemName"
                    [categoryName]="line.item.categoryName"
                    ratio="1/1"
                  />
                </div>
                <div class="cart-row-main">
                  <span class="muted-tag">{{ line.item.categoryName }}</span>
                  <h3>{{ line.item.itemName }}</h3>
                  <p class="muted-text tabular-num">
                    ₹{{ line.item.price | number: '1.2-2' }} each ·
                    {{ line.item.available && line.item.stockQuantity > 0 ? line.item.stockQuantity + ' in stock' : 'Out of stock' }}
                  </p>
                  <p *ngIf="line.quantity > line.item.stockQuantity" class="field-error">
                    Requested quantity exceeds current stock ({{ line.item.stockQuantity }}).
                  </p>
                </div>
              </div>

              <div class="cart-row-controls">
                <qb-quantity-stepper
                  [value]="line.quantity"
                  [min]="1"
                  [max]="Math.max(1, line.item.stockQuantity)"
                  [label]="line.item.itemName"
                  (valueChange)="cart.quantity(line.item.id, $event)"
                />
                <strong class="line-total tabular-num">
                  ₹{{ line.quantity * line.item.price | number: '1.2-2' }}
                </strong>
                <button
                  type="button"
                  class="icon-trash-btn"
                  (click)="cart.remove(line.item.id)"
                  [attr.aria-label]="'Remove ' + line.item.itemName"
                >
                  <qb-icon name="trash" [size]="16" />
                </button>
              </div>
            </article>
          </div>

          <aside class="panel summary-panel">
            <h2>Bag summary</h2>
            <div class="summary-row">
              <span>Dishes</span>
              <span class="tabular-num">{{ cart.count() }}</span>
            </div>
            <div class="summary-row summary-total">
              <span>Estimated subtotal</span>
              <strong class="tabular-num">₹{{ cart.estimatedSubtotal() | number: '1.2-2' }}</strong>
            </div>
            <p class="summary-note">
              Estimate only. Final prices, stock and total are confirmed by the kitchen server at checkout.
            </p>
            <a
              class="button button-tomato full-button"
              [class.button-disabled]="!canCheckout()"
              [attr.aria-disabled]="!canCheckout()"
              [routerLink]="canCheckout() ? '/customer/checkout' : null"
            >
              Proceed to checkout <qb-icon name="arrow-right" [size]="16" />
            </a>
          </aside>
        </div>
      </ng-container>
    </section>

    <qb-confirm-dialog
      [open]="confirmClear()"
      title="Empty your bag?"
      message="All dishes currently in your bag will be removed."
      confirmLabel="Clear bag"
      cancelLabel="Keep items"
      [danger]="true"
      (confirm)="clearBag()"
      (cancel)="confirmClear.set(false)"
    />
  `
})
export class CartComponent implements OnInit {
  protected readonly Math = Math;
  readonly confirmClear = signal(false);

  readonly canCheckout = computed(() => {
    if (this.cart.items().length === 0) return false;
    if (this.cart.unavailableEntries().length > 0) return false;
    return this.cart.items().every(
      line => line.item.available && line.quantity >= 1 && line.quantity <= line.item.stockQuantity
    );
  });

  constructor(readonly cart: CartService) {}

  ngOnInit(): void {
    if (this.cart.entries().length > 0) {
      this.cart.loadMenuForCart();
    }
  }

  clearBag(): void {
    this.cart.clear();
    this.confirmClear.set(false);
  }
}
