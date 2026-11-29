import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { Order, extractApiError } from '../models';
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
          <h1>{{ order() ? 'Delivery #' + order()!.orderId : 'Delivery detail' }}</h1>
        </div>
        <div class="header-actions">
          <button *ngIf="order()" type="button" class="button button-ghost button-sm" [disabled]="loading()" (click)="load()">
            <qb-icon name="refresh" [size]="15" /> Refresh
          </button>
          <a class="button button-ghost button-sm" routerLink="/delivery">
            <qb-icon name="arrow-left" [size]="15" /> All deliveries
          </a>
        </div>
      </div>

      <div *ngIf="loading()" class="loading-state" role="status">
        <span class="loader" aria-hidden="true"></span> Loading delivery details…
      </div>

      <p *ngIf="error()" class="alert error" role="alert">
        <span>{{ error() }}</span>
        <a routerLink="/delivery" class="text-button">Back to assigned orders</a>
      </p>

      <ng-container *ngIf="!loading() && order() as current">
        <p *ngIf="feedback()" class="alert success" role="status">{{ feedback() }}</p>
        <p *ngIf="actionError()" class="alert error" role="alert">{{ actionError() }}</p>

        <div class="two-col-layout">
          <div class="panel">
            <div class="order-head-row">
              <h2>Drop-off details</h2>
              <qb-status-badge [status]="current.orderStatus" />
            </div>

            <div class="detail-meta-grid">
              <div>
                <span class="meta-label">Delivery address</span>
                <p>{{ current.deliveryAddress }}</p>
              </div>
              <div>
                <span class="meta-label">Order timestamp</span>
                <p>{{ current.orderDate | date: 'medium' }}</p>
              </div>
              <div>
                <span class="meta-label">Order total</span>
                <p class="price-emphasis tabular-num">{{ current.currency }} ₹{{ current.totalAmount | number: '1.2-2' }}</p>
              </div>
            </div>

            <h3>Items in package</h3>
            <div class="dish-thumb-list">
              <div class="dish-thumb-row" *ngFor="let line of current.items">
                <div class="mini-thumb">
                  <qb-food-photo [itemName]="line.itemName" ratio="1/1" />
                </div>
                <div class="dish-thumb-copy">
                  <strong>{{ line.itemName }}</strong>
                </div>
                <strong class="tabular-num">× {{ line.quantity }}</strong>
              </div>
            </div>
          </div>

          <aside class="panel summary-panel">
            <h2>Delivery progress</h2>
            <p class="muted-text">
              Status advances sequentially: <strong>READY_FOR_PICKUP → DISPATCHED → DELIVERED</strong>.
            </p>

            <div *ngIf="current.orderStatus === 'READY_FOR_PICKUP'">
              <p class="muted-text">Confirm once you have collected the order from the restaurant kitchen.</p>
              <button
                type="button"
                class="button button-dark full-button"
                [disabled]="updating()"
                (click)="updateStatus('DISPATCHED')"
              >
                {{ updating() ? 'Updating…' : 'Confirm pickup (DISPATCHED)' }}
              </button>
            </div>

            <div *ngIf="current.orderStatus === 'DISPATCHED'">
              <p class="muted-text">Confirm once the order has been handed over to the customer.</p>
              <button
                type="button"
                class="button button-dark full-button"
                [disabled]="updating()"
                (click)="updateStatus('DELIVERED')"
              >
                {{ updating() ? 'Updating…' : 'Confirm handover (DELIVERED)' }}
              </button>
            </div>

            <div *ngIf="current.orderStatus === 'DELIVERED'" class="alert success" role="status">
              <qb-icon name="check" [size]="18" />
              <span>This order has been marked DELIVERED.</span>
            </div>

            <div *ngIf="current.orderStatus === 'CANCELLED'" class="alert error" role="status">
              <span>This order was cancelled.</span>
            </div>
          </aside>
        </div>
      </ng-container>
    </section>
  `
})
export class DeliveryOrderDetailComponent implements OnInit, OnDestroy {
  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly actionError = signal('');
  readonly feedback = signal('');
  readonly updating = signal(false);

  private orderId = 0;
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly route: ActivatedRoute,
    private readonly orderApi: OrderApiService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const id = Number(params.get('id'));
      if (!Number.isFinite(id) || id <= 0) {
        this.loading.set(false);
        this.error.set('Invalid delivery order reference.');
        return;
      }
      this.orderId = id;
      this.load();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.orderApi.deliveryOrders().subscribe({
      next: list => {
        const found = list.find(o => o.orderId === this.orderId) ?? null;
        if (!found) {
          this.error.set('Assigned order not found.');
        }
        this.order.set(found);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(extractApiError(err, 'Could not load delivery details.').message);
        this.loading.set(false);
      }
    });
  }

  updateStatus(next: 'DISPATCHED' | 'DELIVERED'): void {
    this.updating.set(true);
    this.actionError.set('');
    this.feedback.set('');
    this.orderApi.updateDeliveryStatus(this.orderId, next).subscribe({
      next: updated => {
        this.order.set(updated);
        this.updating.set(false);
        this.feedback.set(`Order #${updated.orderId} marked ${updated.orderStatus}.`);
      },
      error: err => {
        this.updating.set(false);
        this.actionError.set(extractApiError(err, 'Could not update delivery status.').message);
      }
    });
  }
}
