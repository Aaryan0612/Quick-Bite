import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Order, PaymentStatus, extractApiError } from '../models';
import { OrderApiService } from '../core/api.services';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { IconComponent } from '../shared/icon.component';
import { FoodPhotoComponent } from '../shared/food-photo.component';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, StatusBadgeComponent, IconComponent, FoodPhotoComponent],
  template: `
    <section class="page-shell">
      <div class="page-header">
        <div>
          <h1>My orders</h1>
          <p class="muted-text">Track kitchen preparation, delivery progress and payment outcomes.</p>
        </div>
        <div class="header-actions">
          <button type="button" class="button button-ghost button-sm" [disabled]="loading()" (click)="load()">
            <qb-icon name="refresh" [size]="15" /> Refresh
          </button>
          <a class="button button-tomato button-sm" routerLink="/menu">Order more</a>
        </div>
      </div>

      <p *ngIf="error()" class="alert error" role="alert">
        <span>{{ error() }}</span>
        <button type="button" class="text-button" (click)="load()">Retry</button>
      </p>

      <div *ngIf="loading()" class="loading-state" role="status">
        <span class="loader" aria-hidden="true"></span> Loading your orders…
      </div>

      <div *ngIf="!loading() && !error() && orders().length === 0" class="empty-state">
        <span class="empty-icon" aria-hidden="true"><qb-icon name="package" [size]="28" /></span>
        <h3>No orders placed yet</h3>
        <p>When you check out, your food orders and live status updates will appear here.</p>
        <a class="button button-tomato" routerLink="/menu">Explore the menu</a>
      </div>

      <div *ngIf="!loading() && orders().length > 0" class="card-stack">
        <article class="panel order-card" *ngFor="let order of orders()">
          <div class="order-card-top">
            <div class="order-thumb-strip" aria-hidden="true">
              <div class="strip-thumb" *ngFor="let line of order.items.slice(0, 3)">
                <qb-food-photo [itemName]="line.itemName" ratio="1/1" />
              </div>
              <span class="strip-more" *ngIf="order.items.length > 3">+{{ order.items.length - 3 }}</span>
            </div>

            <div class="order-card-heading">
              <div class="order-meta-line">
                <span class="mono muted-text">ORDER #{{ order.orderId }}</span>
                <span class="muted-text">· {{ order.orderDate | date: 'medium' }}</span>
              </div>
              <h3>{{ dishSummary(order) }}</h3>
              <p class="order-address">{{ order.deliveryAddress }}</p>
            </div>

            <div class="order-card-right">
              <strong class="order-card-price tabular-num">{{ order.currency }} ₹{{ order.totalAmount | number: '1.2-2' }}</strong>
              <div class="badge-group">
                <qb-status-badge [status]="order.orderStatus" />
                <qb-status-badge
                  *ngIf="latestPaymentStatus(order) as payStatus"
                  [status]="payStatus"
                  kind="payment"
                />
              </div>
            </div>
          </div>

          <div class="order-card-bottom">
            <span class="muted-text tabular-num">
              {{ itemCount(order) }} {{ itemCount(order) === 1 ? 'dish' : 'dishes' }}
            </span>
            <a
              class="button button-sm"
              [ngClass]="order.orderStatus === 'PENDING_PAYMENT' ? 'button-tomato' : 'button-ghost'"
              [routerLink]="['/customer/orders', order.orderId]"
            >
              {{ order.orderStatus === 'PENDING_PAYMENT' ? 'Complete payment' : 'Track order' }}
              <qb-icon name="arrow-right" [size]="15" />
            </a>
          </div>
        </article>
      </div>
    </section>
  `
})
export class CustomerOrdersComponent implements OnInit {
  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  constructor(private readonly orderApi: OrderApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.orderApi.orders().subscribe({
      next: list => {
        this.orders.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(extractApiError(err, 'Could not load your orders.').message);
        this.loading.set(false);
      }
    });
  }

  itemCount(order: Order): number {
    return order.items.reduce((sum, line) => sum + line.quantity, 0);
  }

  dishSummary(order: Order): string {
    if (!order.items.length) return `Order #${order.orderId}`;
    const preview = order.items
      .slice(0, 2)
      .map(line => `${line.itemName} × ${line.quantity}`)
      .join(', ');
    return order.items.length > 2 ? `${preview} +${order.items.length - 2} more` : preview;
  }

  latestPaymentStatus(order: Order): PaymentStatus | null {
    if (!order.paymentAttempts?.length) return null;
    return order.paymentAttempts[order.paymentAttempts.length - 1].status;
  }
}
