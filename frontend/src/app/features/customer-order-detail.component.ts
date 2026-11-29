import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import {
  DemoOutcome,
  ORDER_STATUS_LABELS,
  ORDER_WORKFLOW_STEPS,
  Order,
  OrderStatus,
  PaymentResponse,
  extractApiError
} from '../models';
import { CartService } from '../core/cart.service';
import { OrderApiService } from '../core/api.services';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { IconComponent } from '../shared/icon.component';
import { FoodPhotoComponent } from '../shared/food-photo.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    IconComponent,
    FoodPhotoComponent
  ],
  template: `
    <section class="page-shell">
      <div class="page-header">
        <div>
          <h1>{{ order() ? 'Order #' + order()!.orderId : 'Order summary' }}</h1>
          <p class="muted-text" *ngIf="order() as current">
            Placed {{ current.orderDate | date: 'medium' }} · {{ current.deliveryAddress }}
          </p>
        </div>
        <div class="header-actions">
          <button *ngIf="order()" type="button" class="button button-ghost button-sm" [disabled]="loading()" (click)="refresh()">
            <qb-icon name="refresh" [size]="15" /> Refresh
          </button>
          <a class="button button-ghost button-sm" routerLink="/customer/orders">
            <qb-icon name="arrow-left" [size]="15" /> My orders
          </a>
        </div>
      </div>

      <div *ngIf="loading()" class="loading-state" role="status">
        <span class="loader" aria-hidden="true"></span> Loading order details…
      </div>

      <p *ngIf="error()" class="alert error" role="alert">
        <span>{{ error() }}</span>
        <a routerLink="/customer/orders" class="text-button">Back to my orders</a>
      </p>

      <ng-container *ngIf="!loading() && order() as current">
        <div *ngIf="feedback()" class="alert success" role="status">{{ feedback() }}</div>
        <div *ngIf="actionError()" class="alert error" role="alert">{{ actionError() }}</div>

        <div class="panel" *ngIf="current.orderStatus === 'CANCELLED'">
          <div class="order-head-row">
            <strong>Order cancelled</strong>
            <qb-status-badge [status]="current.orderStatus" />
          </div>
          <p class="muted-text">
            This order will not be prepared or delivered. Any refund for an already-paid order is arranged manually outside QuickBite.
          </p>
        </div>

        <div class="panel" *ngIf="current.orderStatus !== 'CANCELLED' && current.orderStatus !== 'PENDING_PAYMENT'">
          <div class="order-head-row">
            <h2>Live progress</h2>
            <qb-status-badge [status]="current.orderStatus" />
          </div>
          <ol class="timeline" aria-label="Order lifecycle steps">
            <li
              *ngFor="let step of workflowSteps; let idx = index"
              class="timeline-step"
              [class.step-done]="stepIndex(current.orderStatus) >= idx"
              [class.step-current]="current.orderStatus === step"
            >
              <span class="step-dot" aria-hidden="true"></span>
              <span class="step-name">{{ statusLabel(step) }}</span>
            </li>
          </ol>
        </div>

        <div class="two-col-layout">
          <div class="card-stack">
            <div class="panel">
              <div class="order-head-row">
                <h2>What you ordered</h2>
                <strong class="price-emphasis tabular-num">{{ current.currency }} ₹{{ current.totalAmount | number: '1.2-2' }}</strong>
              </div>

              <div class="dish-thumb-list">
                <div class="dish-thumb-row" *ngFor="let line of current.items">
                  <div class="mini-thumb">
                    <qb-food-photo [itemName]="line.itemName" ratio="1/1" />
                  </div>
                  <div class="dish-thumb-copy">
                    <strong>{{ line.itemName }}</strong>
                    <span class="muted-text tabular-num">{{ line.quantity }} × ₹{{ line.unitPrice | number: '1.2-2' }}</span>
                  </div>
                  <strong class="tabular-num">₹{{ line.lineTotal | number: '1.2-2' }}</strong>
                </div>
              </div>

              <div class="detail-meta-grid">
                <div>
                  <span class="meta-label">Delivery address</span>
                  <p>{{ current.deliveryAddress }}</p>
                </div>
                <div *ngIf="current.deliveryPartnerId !== null">
                  <span class="meta-label">Delivery partner</span>
                  <p>Partner #{{ current.deliveryPartnerId }} assigned</p>
                </div>
              </div>
            </div>

            <!-- Collapsible technical payment attempt disclosure -->
            <div class="panel">
              <button
                type="button"
                class="disclosure-toggle"
                [attr.aria-expanded]="showPaymentDetails()"
                (click)="showPaymentDetails.set(!showPaymentDetails())"
              >
                <span>
                  <strong>Payment &amp; receipt details</strong>
                  <span class="muted-text">
                    ({{ current.paymentAttempts.length }} {{ current.paymentAttempts.length === 1 ? 'attempt' : 'attempts' }})
                  </span>
                </span>
                <span class="disclosure-pill">{{ showPaymentDetails() ? 'Hide' : 'Show' }}</span>
              </button>

              <div *ngIf="showPaymentDetails()" class="disclosure-body">
                <p *ngIf="!current.paymentAttempts.length" class="muted-text">
                  No payment attempts recorded yet for this order.
                </p>
                <div *ngIf="current.paymentAttempts.length" class="attempt-cards">
                  <div class="attempt-row" *ngFor="let attempt of current.paymentAttempts">
                    <div>
                      <strong class="mono">#{{ attempt.paymentAttemptId }} · {{ attempt.paymentMethod }}</strong>
                      <p class="muted-text">{{ attempt.paymentDate | date: 'medium' }}</p>
                      <p class="mono muted-text" *ngIf="attempt.transactionReference">
                        Ref: {{ attempt.transactionReference }}
                      </p>
                    </div>
                    <qb-status-badge [status]="attempt.status" kind="payment" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <aside class="card-stack">
            <div class="panel summary-panel" *ngIf="current.orderStatus === 'PENDING_PAYMENT'">
              <h2>Complete payment</h2>
              <p class="muted-text">
                This order is saved and awaiting verified payment. Choose a mock outcome to complete or test retry.
              </p>

              <fieldset class="demo-outcome-group">
                <legend>Demo payment outcome</legend>
                <label class="radio-card" [class.radio-selected]="demoOutcome === 'SUCCESS'">
                  <input type="radio" name="detailDemoOutcome" value="SUCCESS" [(ngModel)]="demoOutcome" />
                  <div>
                    <strong>Simulate SUCCESS</strong>
                    <span>Places order for kitchen confirmation</span>
                  </div>
                </label>
                <label class="radio-card" [class.radio-selected]="demoOutcome === 'FAILED'">
                  <input type="radio" name="detailDemoOutcome" value="FAILED" [(ngModel)]="demoOutcome" />
                  <div>
                    <strong>Simulate FAILED</strong>
                    <span>Keeps order PENDING_PAYMENT</span>
                  </div>
                </label>
              </fieldset>

              <div *ngIf="paymentResponse() as res" class="alert" [ngClass]="res.paymentStatus === 'SUCCESS' ? 'success' : 'error'" role="status">
                {{ res.paymentStatus }} · {{ res.message }}
              </div>

              <button type="button" class="button button-tomato full-button" [disabled]="paying()" (click)="retryPayment(current.orderId)">
                {{ paying() ? 'Processing…' : 'Pay ₹' + (current.totalAmount | number: '1.2-2') }}
              </button>
            </div>

            <div class="panel summary-panel" *ngIf="canCancel(current)">
              <h2>Cancel order</h2>
              <p class="muted-text">
                Available only while status is <strong>PLACED</strong> or <strong>CONFIRMED</strong>, before food preparation begins.
              </p>
              <button
                type="button"
                class="button button-danger full-button"
                [disabled]="cancelling()"
                (click)="confirmCancelOpen.set(true)"
              >
                Cancel order
              </button>
            </div>
          </aside>
        </div>
      </ng-container>
    </section>

    <qb-confirm-dialog
      [open]="confirmCancelOpen()"
      [title]="'Cancel Order #' + (order()?.orderId ?? '') + '?'"
      message="Once cancelled, this order cannot be restored or prepared."
      note="Any refund for an already-paid order is arranged manually outside QuickBite."
      confirmLabel="Yes, cancel order"
      cancelLabel="Keep order"
      busyLabel="Cancelling…"
      [danger]="true"
      [busy]="cancelling()"
      (confirm)="performCancel()"
      (cancel)="confirmCancelOpen.set(false)"
    />
  `
})
export class CustomerOrderDetailComponent implements OnInit, OnDestroy {
  readonly workflowSteps = ORDER_WORKFLOW_STEPS;
  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly actionError = signal('');
  readonly feedback = signal('');
  readonly paying = signal(false);
  readonly cancelling = signal(false);
  readonly confirmCancelOpen = signal(false);
  readonly showPaymentDetails = signal(false);
  readonly paymentResponse = signal<PaymentResponse | null>(null);

  demoOutcome: DemoOutcome = 'SUCCESS';
  private orderId = 0;
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly route: ActivatedRoute,
    private readonly orderApi: OrderApiService,
    private readonly cart: CartService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const id = Number(params.get('id'));
      if (!Number.isFinite(id) || id <= 0) {
        this.loading.set(false);
        this.error.set('Invalid order reference.');
        return;
      }
      this.orderId = id;
      this.refresh();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  refresh(): void {
    this.loading.set(true);
    this.error.set('');
    this.orderApi.order(this.orderId).subscribe({
      next: value => {
        this.order.set(value);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(extractApiError(err, 'Order not found.').message);
        this.loading.set(false);
      }
    });
  }

  stepIndex(status: OrderStatus): number {
    return this.workflowSteps.indexOf(status);
  }

  statusLabel(status: OrderStatus): string {
    return ORDER_STATUS_LABELS[status];
  }

  canCancel(order: Order): boolean {
    return order.orderStatus === 'PLACED' || order.orderStatus === 'CONFIRMED';
  }

  retryPayment(orderId: number): void {
    this.paying.set(true);
    this.actionError.set('');
    this.feedback.set('');
    this.orderApi.pay(orderId, this.demoOutcome).subscribe({
      next: res => {
        this.paymentResponse.set(res);
        if (res.paymentStatus === 'SUCCESS' && res.orderStatus === 'PLACED') {
          this.cart.clear();
          this.feedback.set(res.message);
        }
        this.paying.set(false);
        this.refresh();
      },
      error: err => {
        this.actionError.set(extractApiError(err, 'Payment attempt could not complete.').message);
        this.paying.set(false);
      }
    });
  }

  performCancel(): void {
    const current = this.order();
    if (!current) return;
    this.cancelling.set(true);
    this.actionError.set('');
    this.feedback.set('');

    this.orderApi.cancel(current.orderId).subscribe({
      next: updated => {
        this.order.set(updated);
        this.cancelling.set(false);
        this.confirmCancelOpen.set(false);
        this.feedback.set(
          'Order #' + updated.orderId + ' is now CANCELLED. Any refund for a paid order is arranged manually outside QuickBite.'
        );
      },
      error: err => {
        this.cancelling.set(false);
        this.confirmCancelOpen.set(false);
        this.actionError.set(extractApiError(err, 'This order could not be cancelled.').message);
        this.refresh();
      }
    });
  }
}
