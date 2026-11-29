import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminStatusRequest, Order, OrderStatus, User, extractApiError } from '../models';
import { OrderApiService } from '../core/api.services';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { IconComponent } from '../shared/icon.component';
import { FoodPhotoComponent } from '../shared/food-photo.component';

type PaidFilter = '' | 'PLACED' | 'CONFIRMED' | 'PREPARING' | 'READY_FOR_PICKUP';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, StatusBadgeComponent, IconComponent, FoodPhotoComponent],
  template: `
    <section class="page-shell">
      <div class="page-header">
        <div>
          <h1>Paid order queue</h1>
          <p class="muted-text">Only verified paid orders appear here. Advance preparation stages and assign a partner once ready for pickup.</p>
        </div>
        <button type="button" class="button button-ghost button-sm" [disabled]="loading()" (click)="load()">
          <qb-icon name="refresh" [size]="15" /> Refresh
        </button>
      </div>

      <div class="menu-toolbar">
        <div class="category-chips" role="group" aria-label="Filter paid orders by status">
          <button type="button" *ngFor="let f of filters" [class.selected]="statusFilter() === f.value" (click)="setFilter(f.value)">
            {{ f.label }}
          </button>
        </div>
      </div>

      <p *ngIf="feedback()" class="alert success" role="status">{{ feedback() }}</p>
      <p *ngIf="error()" class="alert error" role="alert">
        <span>{{ error() }}</span>
        <button type="button" class="text-button" (click)="load()">Retry</button>
      </p>

      <div *ngIf="loading()" class="loading-state" role="status">
        <span class="loader" aria-hidden="true"></span> Loading paid order queue…
      </div>

      <div *ngIf="!loading() && !error() && orders().length === 0" class="empty-state">
        <span class="empty-icon" aria-hidden="true"><qb-icon name="package" [size]="28" /></span>
        <h3>No paid orders in this state</h3>
        <p>Unpaid orders remain hidden from kitchen operations until payment is verified.</p>
      </div>

      <div *ngIf="!loading() && orders().length > 0" class="card-stack">
        <article class="panel order-card" *ngFor="let order of orders()">
          <div class="order-card-top">
            <div>
              <h3>Order #{{ order.orderId }} · <span class="tabular-num">{{ order.currency }} ₹{{ order.totalAmount | number: '1.2-2' }}</span></h3>
              <p class="muted-text">
                Customer #{{ order.customerId }} · {{ order.orderDate | date: 'medium' }}
              </p>
            </div>
            <div class="badge-group">
              <qb-status-badge [status]="order.orderStatus" />
              <qb-status-badge status="SUCCESS" kind="payment" />
            </div>
          </div>

          <p class="order-address"><strong>Deliver to:</strong> {{ order.deliveryAddress }}</p>

          <div tabindex="0" role="region" [attr.aria-label]="'Items for order ' + order.orderId" class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Dish</th>
                  <th>Qty</th>
                  <th>Unit price</th>
                  <th>Line total</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let line of order.items">
                  <td>
                    <div class="table-dish-cell">
                      <div class="tiny-thumb">
                        <qb-food-photo [itemName]="line.itemName" ratio="1/1" />
                      </div>
                      <span>{{ line.itemName }}</span>
                    </div>
                  </td>
                  <td class="tabular-num">{{ line.quantity }}</td>
                  <td class="tabular-num">₹{{ line.unitPrice | number: '1.2-2' }}</td>
                  <td class="tabular-num">₹{{ line.lineTotal | number: '1.2-2' }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="admin-order-actions">
            <ng-container *ngIf="nextStatus(order.orderStatus) as next">
              <button
                type="button"
                class="button button-dark button-sm"
                [disabled]="busyOrderId() === order.orderId"
                (click)="advance(order.orderId, next.status)"
              >
                {{ busyOrderId() === order.orderId ? 'Updating…' : next.label }}
                <qb-icon name="arrow-right" [size]="15" />
              </button>
            </ng-container>

            <!-- Partner Assignment: ONLY when READY_FOR_PICKUP -->
            <ng-container *ngIf="order.orderStatus === 'READY_FOR_PICKUP'">
              <div *ngIf="order.deliveryPartnerId !== null" class="assigned-pill">
                <qb-icon name="truck" [size]="16" />
                <span>Assigned: {{ partnerLabel(order.deliveryPartnerId) }}</span>
              </div>

              <div *ngIf="order.deliveryPartnerId === null" class="assign-box">
                <ng-container *ngIf="partners().length > 0; else noPartners">
                  <select
                    class="inline-select"
                    [ngModel]="selectedPartner[order.orderId] || ''"
                    (ngModelChange)="selectedPartner[order.orderId] = +$event"
                    [attr.aria-label]="'Select delivery partner for order ' + order.orderId"
                  >
                    <option value="" disabled>Select available partner…</option>
                    <option *ngFor="let partner of partners()" [value]="partner.id">
                      {{ partner.fullName }} ({{ partner.email }})
                    </option>
                  </select>
                  <button
                    type="button"
                    class="button button-dark button-sm"
                    [disabled]="!selectedPartner[order.orderId] || busyOrderId() === order.orderId"
                    (click)="assign(order.orderId)"
                  >
                    {{ busyOrderId() === order.orderId ? 'Assigning…' : 'Assign partner' }}
                  </button>
                </ng-container>
                <ng-template #noPartners>
                  <span class="muted-text">No available delivery partners right now.</span>
                </ng-template>
              </div>
            </ng-container>
          </div>
        </article>
      </div>
    </section>
  `
})
export class AdminOrdersComponent implements OnInit {
  readonly filters: { label: string; value: PaidFilter }[] = [
    { label: 'All active paid', value: '' },
    { label: 'PLACED', value: 'PLACED' },
    { label: 'CONFIRMED', value: 'CONFIRMED' },
    { label: 'PREPARING', value: 'PREPARING' },
    { label: 'READY_FOR_PICKUP', value: 'READY_FOR_PICKUP' }
  ];

  readonly statusFilter = signal<PaidFilter>('');
  readonly orders = signal<Order[]>([]);
  readonly partners = signal<User[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly feedback = signal('');
  readonly busyOrderId = signal<number | null>(null);

  selectedPartner: Record<number, number> = {};
  private partnerDirectory: Record<number, User> = {};

  constructor(private readonly orderApi: OrderApiService) {}

  ngOnInit(): void {
    this.load();
  }

  setFilter(value: PaidFilter): void {
    this.statusFilter.set(value);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.orderApi.adminOrders(this.statusFilter()).subscribe({
      next: list => {
        this.orders.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(extractApiError(err, 'Could not load paid orders.').message);
        this.loading.set(false);
      }
    });
    this.loadPartners();
  }

  loadPartners(): void {
    this.orderApi.deliveryPartners().subscribe({
      next: list => {
        this.partners.set(list);
        for (const p of list) {
          this.partnerDirectory[p.id] = p;
        }
      },
      error: () => {
        // Partner load errors surface if admin attempts assignment.
      }
    });
  }

  nextStatus(status: OrderStatus): { status: AdminStatusRequest['status']; label: string } | null {
    if (status === 'PLACED') return { status: 'CONFIRMED', label: 'Confirm order (CONFIRMED)' };
    if (status === 'CONFIRMED') return { status: 'PREPARING', label: 'Start preparing (PREPARING)' };
    if (status === 'PREPARING') return { status: 'READY_FOR_PICKUP', label: 'Ready for pickup (READY_FOR_PICKUP)' };
    return null;
  }

  advance(orderId: number, status: AdminStatusRequest['status']): void {
    this.busyOrderId.set(orderId);
    this.error.set('');
    this.feedback.set('');
    this.orderApi.updateAdminStatus(orderId, status).subscribe({
      next: updated => {
        this.busyOrderId.set(null);
        this.feedback.set(`Order #${updated.orderId} moved to ${updated.orderStatus}.`);
        this.load();
      },
      error: err => {
        this.busyOrderId.set(null);
        this.error.set(extractApiError(err, 'Could not update order status.').message);
      }
    });
  }

  assign(orderId: number): void {
    const partnerId = this.selectedPartner[orderId];
    if (!partnerId) return;
    this.busyOrderId.set(orderId);
    this.error.set('');
    this.feedback.set('');
    this.orderApi.assignPartner(orderId, partnerId).subscribe({
      next: updated => {
        this.busyOrderId.set(null);
        this.feedback.set(
          `Assigned ${this.partnerLabel(partnerId)} to Order #${updated.orderId}.`
        );
        this.load();
      },
      error: err => {
        this.busyOrderId.set(null);
        this.error.set(extractApiError(err, 'Could not assign delivery partner.').message);
        this.loadPartners();
      }
    });
  }

  partnerLabel(partnerId: number): string {
    const known = this.partnerDirectory[partnerId];
    return known ? `${known.fullName} (#${partnerId})` : `Partner #${partnerId}`;
  }
}
