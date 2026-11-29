import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Order, extractApiError } from '../models';
import { OrderApiService } from '../core/api.services';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { IconComponent } from '../shared/icon.component';
import { FoodPhotoComponent } from '../shared/food-photo.component';

type DeliveryFilter = 'ACTIVE' | 'COMPLETED' | 'ALL';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, StatusBadgeComponent, IconComponent, FoodPhotoComponent],
  template: `
    <section class="page-shell">
      <div class="page-header">
        <div>
          <h1>Assigned deliveries</h1>
          <p class="muted-text">Only orders assigned to your account appear here. Confirm pickup as DISPATCHED and handover as DELIVERED.</p>
        </div>
        <button type="button" class="button button-ghost button-sm" [disabled]="loading()" (click)="load()">
          <qb-icon name="refresh" [size]="15" /> Refresh
        </button>
      </div>

      <div class="menu-toolbar">
        <div class="category-chips" role="group" aria-label="Filter assigned deliveries">
          <button type="button" [class.selected]="filter() === 'ACTIVE'" (click)="filter.set('ACTIVE')">
            Active ({{ activeCount() }})
          </button>
          <button type="button" [class.selected]="filter() === 'COMPLETED'" (click)="filter.set('COMPLETED')">
            Completed ({{ completedCount() }})
          </button>
          <button type="button" [class.selected]="filter() === 'ALL'" (click)="filter.set('ALL')">
            All ({{ orders().length }})
          </button>
        </div>
      </div>

      <p *ngIf="feedback()" class="alert success" role="status">{{ feedback() }}</p>
      <p *ngIf="error()" class="alert error" role="alert">
        <span>{{ error() }}</span>
        <button type="button" class="text-button" (click)="load()">Retry</button>
      </p>

      <div *ngIf="loading()" class="loading-state" role="status">
        <span class="loader" aria-hidden="true"></span> Loading assigned deliveries…
      </div>

      <div *ngIf="!loading() && !error() && visibleOrders().length === 0" class="empty-state">
        <span class="empty-icon" aria-hidden="true"><qb-icon name="truck" [size]="28" /></span>
        <h3>No deliveries in this view</h3>
        <p>When the kitchen assigns an order ready for pickup to you, it will appear here.</p>
      </div>

      <div *ngIf="!loading() && visibleOrders().length > 0" class="card-stack">
        <article class="panel order-card" *ngFor="let order of visibleOrders()">
          <div class="order-card-top">
            <div class="order-thumb-strip" aria-hidden="true">
              <div class="strip-thumb" *ngFor="let line of order.items.slice(0, 2)">
                <qb-food-photo [itemName]="line.itemName" ratio="1/1" />
              </div>
            </div>
            <div class="order-card-heading">
              <h3>Order #{{ order.orderId }} · <span class="tabular-num">{{ order.currency }} ₹{{ order.totalAmount | number: '1.2-2' }}</span></h3>
              <p class="muted-text">{{ itemCount(order) }} {{ itemCount(order) === 1 ? 'item' : 'items' }} · {{ order.orderDate | date: 'medium' }}</p>
            </div>
            <qb-status-badge [status]="order.orderStatus" />
          </div>

          <p class="order-address"><strong>Drop-off address:</strong> {{ order.deliveryAddress }}</p>

          <div class="order-card-bottom">
            <a class="button button-ghost button-sm" [routerLink]="['/delivery/orders', order.orderId]">
              Open delivery details <qb-icon name="arrow-right" [size]="15" />
            </a>

            <div class="delivery-quick-actions">
              <button
                *ngIf="order.orderStatus === 'READY_FOR_PICKUP'"
                type="button"
                class="button button-dark button-sm"
                [disabled]="busyOrderId() === order.orderId"
                (click)="advance(order.orderId, 'DISPATCHED')"
              >
                {{ busyOrderId() === order.orderId ? 'Updating…' : 'Mark DISPATCHED' }}
              </button>

              <button
                *ngIf="order.orderStatus === 'DISPATCHED'"
                type="button"
                class="button button-dark button-sm"
                [disabled]="busyOrderId() === order.orderId"
                (click)="advance(order.orderId, 'DELIVERED')"
              >
                {{ busyOrderId() === order.orderId ? 'Updating…' : 'Mark DELIVERED' }}
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>
  `
})
export class DeliveryComponent implements OnInit {
  readonly orders = signal<Order[]>([]);
  readonly filter = signal<DeliveryFilter>('ACTIVE');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly feedback = signal('');
  readonly busyOrderId = signal<number | null>(null);

  readonly activeCount = computed(() =>
    this.orders().filter(o => o.orderStatus === 'READY_FOR_PICKUP' || o.orderStatus === 'DISPATCHED').length
  );
  readonly completedCount = computed(() =>
    this.orders().filter(o => o.orderStatus === 'DELIVERED' || o.orderStatus === 'CANCELLED').length
  );
  readonly visibleOrders = computed(() => {
    const mode = this.filter();
    if (mode === 'ACTIVE') {
      return this.orders().filter(
        o => o.orderStatus === 'READY_FOR_PICKUP' || o.orderStatus === 'DISPATCHED'
      );
    }
    if (mode === 'COMPLETED') {
      return this.orders().filter(
        o => o.orderStatus === 'DELIVERED' || o.orderStatus === 'CANCELLED'
      );
    }
    return this.orders();
  });

  constructor(private readonly orderApi: OrderApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.orderApi.deliveryOrders().subscribe({
      next: list => {
        this.orders.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(extractApiError(err, 'Could not load assigned deliveries.').message);
        this.loading.set(false);
      }
    });
  }

  itemCount(order: Order): number {
    return order.items.reduce((sum, line) => sum + line.quantity, 0);
  }

  advance(orderId: number, status: 'DISPATCHED' | 'DELIVERED'): void {
    this.busyOrderId.set(orderId);
    this.error.set('');
    this.feedback.set('');
    this.orderApi.updateDeliveryStatus(orderId, status).subscribe({
      next: updated => {
        this.busyOrderId.set(null);
        this.feedback.set(`Order #${updated.orderId} updated to ${updated.orderStatus}.`);
        this.load();
      },
      error: err => {
        this.busyOrderId.set(null);
        this.error.set(extractApiError(err, 'Could not update delivery status.').message);
      }
    });
  }
}
