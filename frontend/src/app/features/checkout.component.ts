import { Component, ElementRef, OnInit, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { gsap } from 'gsap';
import { DemoOutcome, Order, PaymentResponse, extractApiError } from '../models';
import { CartService } from '../core/cart.service';
import { OrderApiService } from '../core/api.services';
import { StatusBadgeComponent } from '../shared/status-badge.component';
import { IconComponent } from '../shared/icon.component';
import { FoodPhotoComponent } from '../shared/food-photo.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
    IconComponent,
    FoodPhotoComponent
  ],
  template: `
    <section class="page-shell">
      <div class="page-header">
        <div>
          <h1>{{ paymentResult()?.paymentStatus === 'SUCCESS' ? 'Order confirmed' : 'Checkout & payment' }}</h1>
          <p class="muted-text" *ngIf="!createdOrder()">Enter your delivery address to lock in server-verified pricing.</p>
        </div>
        <a *ngIf="!createdOrder()" class="button button-ghost button-sm" routerLink="/customer/cart">
          <qb-icon name="arrow-left" [size]="15" /> Back to bag
        </a>
      </div>

      <div *ngIf="!createdOrder() && cart.entries().length === 0" class="empty-state">
        <span class="empty-icon" aria-hidden="true"><qb-icon name="utensils" [size]="28" /></span>
        <h3>Nothing ready to check out</h3>
        <p>Add dishes to your bag before checking out.</p>
        <a class="button button-tomato" routerLink="/menu">Browse menu</a>
      </div>

      <!-- STEP 1: Delivery Address & Checkout -->
      <div class="two-col-layout" *ngIf="!createdOrder() && cart.entries().length > 0">
        <div class="panel">
          <h2>1. Where are we delivering?</h2>
          <p class="muted-text">
            We send only your delivery address, dish IDs and quantities. Prices and totals are computed strictly by the backend.
          </p>

          <form [formGroup]="addressForm" (ngSubmit)="placeOrder()" novalidate>
            <div class="field-group">
              <label for="deliveryAddress">Delivery address</label>
              <textarea
                id="deliveryAddress"
                rows="3"
                formControlName="deliveryAddress"
                placeholder="Flat 12, Example Road, Navi Mumbai"
                [class.input-invalid]="addressError()"
              ></textarea>
              <span *ngIf="addressError()" class="field-error">{{ addressError() }}</span>
            </div>

            <p *ngIf="checkoutError()" class="alert error" role="alert">{{ checkoutError() }}</p>

            <button type="submit" class="button button-tomato full-button" [disabled]="submittingOrder()">
              {{ submittingOrder() ? 'Verifying with kitchen…' : 'Confirm address & calculate total' }}
            </button>
          </form>
        </div>

        <aside class="panel summary-panel">
          <h2>In your bag</h2>
          <div *ngIf="cart.loadingMenu() && !cart.menuLoaded()" class="loading-state">
            <span class="loader" aria-hidden="true"></span> Loading prices…
          </div>

          <div class="dish-thumb-list" *ngIf="cart.items().length > 0">
            <div class="dish-thumb-row" *ngFor="let line of cart.items()">
              <div class="mini-thumb">
                <qb-food-photo [itemName]="line.item.itemName" [categoryName]="line.item.categoryName" ratio="1/1" />
              </div>
              <div class="dish-thumb-copy">
                <strong>{{ line.item.itemName }}</strong>
                <span class="muted-text tabular-num">{{ line.quantity }} × ₹{{ line.item.price | number: '1.2-2' }}</span>
              </div>
              <strong class="tabular-num">₹{{ line.quantity * line.item.price | number: '1.2-2' }}</strong>
            </div>
          </div>

          <div class="summary-row summary-total" *ngIf="cart.items().length > 0">
            <span>Estimated subtotal</span>
            <strong class="tabular-num">₹{{ cart.estimatedSubtotal() | number: '1.2-2' }}</strong>
          </div>
          <p class="summary-note">Final server-verified total appears in step 2 before payment.</p>
        </aside>
      </div>

      <!-- STEP 2: Server-Confirmed Order & Test-Mode Payment -->
      <div class="two-col-layout" *ngIf="createdOrder() as order">
        <div class="panel">
          <div class="order-head-row">
            <div>
              <span class="mono muted-text">ORDER #{{ order.orderId }}</span>
              <h2>{{ paymentResult()?.paymentStatus === 'SUCCESS' ? 'Kitchen received your order' : '2. Review total & pay' }}</h2>
            </div>
            <qb-status-badge [status]="order.orderStatus" />
          </div>

          <div class="detail-meta-grid">
            <div>
              <span class="meta-label">Delivery address</span>
              <p>{{ order.deliveryAddress }}</p>
            </div>
            <div>
              <span class="meta-label">Verified server total</span>
              <p class="price-emphasis tabular-num">{{ order.currency }} ₹{{ order.totalAmount | number: '1.2-2' }}</p>
            </div>
          </div>

          <h3>Your dishes</h3>
          <div class="dish-thumb-list">
            <div class="dish-thumb-row" *ngFor="let item of order.items">
              <div class="mini-thumb">
                <qb-food-photo [itemName]="item.itemName" ratio="1/1" />
              </div>
              <div class="dish-thumb-copy">
                <strong>{{ item.itemName }}</strong>
                <span class="muted-text tabular-num">{{ item.quantity }} × ₹{{ item.unitPrice | number: '1.2-2' }}</span>
              </div>
              <strong class="tabular-num">₹{{ item.lineTotal | number: '1.2-2' }}</strong>
            </div>
          </div>
        </div>

        <aside class="panel summary-panel" #paymentCard>
          <ng-container *ngIf="order.orderStatus === 'PENDING_PAYMENT'">
            <h2>Test-mode payment</h2>
            <p class="muted-text">
              Method: <strong>TEST</strong>. Outcome is verified by the backend adapter — never marked paid in the browser.
            </p>

            <fieldset class="demo-outcome-group">
              <legend>Demo outcome (local mock adapter)</legend>
              <label class="radio-card" [class.radio-selected]="demoOutcome === 'SUCCESS'">
                <input type="radio" name="demoOutcome" value="SUCCESS" [(ngModel)]="demoOutcome" />
                <div>
                  <strong>Simulate SUCCESS</strong>
                  <span>Records verified payment and sends order to kitchen</span>
                </div>
              </label>
              <label class="radio-card" [class.radio-selected]="demoOutcome === 'FAILED'">
                <input type="radio" name="demoOutcome" value="FAILED" [(ngModel)]="demoOutcome" />
                <div>
                  <strong>Simulate FAILED</strong>
                  <span>Order stays PENDING_PAYMENT so you can retry</span>
                </div>
              </label>
            </fieldset>

            <div *ngIf="paymentResult() as res" class="alert" [ngClass]="res.paymentStatus === 'SUCCESS' ? 'success' : 'error'" role="status">
              <div>
                <strong>{{ res.paymentStatus }} · {{ res.message }}</strong>
                <p class="muted-text mono" *ngIf="res.transactionReference">
                  Ref: {{ res.transactionReference }}
                </p>
              </div>
            </div>

            <p *ngIf="paymentError()" class="alert error" role="alert">{{ paymentError() }}</p>

            <button
              type="button"
              class="button button-tomato full-button"
              [disabled]="paying()"
              (click)="submitPayment(order.orderId)"
            >
              {{ paying() ? 'Verifying payment…' : paymentResult()?.paymentStatus === 'FAILED' ? 'Retry payment' : 'Pay ₹' + (order.totalAmount | number: '1.2-2') }}
            </button>

            <a class="button button-ghost full-button" [routerLink]="['/customer/orders', order.orderId]">
              View order details
            </a>
          </ng-container>

          <ng-container *ngIf="order.orderStatus === 'PLACED' && paymentResult() as res">
            <div class="alert success" role="status">
              <div>
                <strong>{{ res.message }}</strong>
                <p class="mono">Ref: {{ res.transactionReference }}</p>
              </div>
            </div>

            <div class="summary-row">
              <span>Order reference</span>
              <strong class="mono">#{{ order.orderId }}</strong>
            </div>
            <div class="summary-row">
              <span>Status</span>
              <qb-status-badge [status]="order.orderStatus" />
            </div>
            <div class="summary-row summary-total">
              <span>Paid total</span>
              <strong class="tabular-num">{{ order.currency }} ₹{{ order.totalAmount | number: '1.2-2' }}</strong>
            </div>

            <a class="button button-dark full-button" [routerLink]="['/customer/orders', order.orderId]">
              Track order #{{ order.orderId }} <qb-icon name="arrow-right" [size]="16" />
            </a>
            <a class="button button-ghost full-button" routerLink="/customer/orders">
              View all my orders
            </a>
          </ng-container>
        </aside>
      </div>
    </section>
  `
})
export class CheckoutComponent implements OnInit {
  readonly createdOrder = signal<Order | null>(null);
  readonly paymentResult = signal<PaymentResponse | null>(null);
  readonly submittingOrder = signal(false);
  readonly paying = signal(false);
  readonly checkoutError = signal('');
  readonly paymentError = signal('');
  readonly serverFieldErrors = signal<Record<string, string>>({});

  @ViewChild('paymentCard') paymentCardRef?: ElementRef<HTMLElement>;

  demoOutcome: DemoOutcome = 'SUCCESS';
  submitted = false;
  readonly addressForm;

  constructor(
    fb: FormBuilder,
    readonly cart: CartService,
    private readonly orderApi: OrderApiService
  ) {
    this.addressForm = fb.group({
      deliveryAddress: ['', [Validators.required, Validators.maxLength(2000)]]
    });
  }

  ngOnInit(): void {
    if (this.cart.entries().length > 0) {
      this.cart.loadMenuForCart();
    }
  }

  addressError(): string {
    const fieldErr = this.serverFieldErrors()['deliveryAddress'];
    if (fieldErr) return fieldErr;
    const ctrl = this.addressForm.controls['deliveryAddress'];
    if (!(ctrl.invalid && (ctrl.touched || this.submitted))) return '';
    if (ctrl.hasError('required')) return 'Please enter a delivery address.';
    if (ctrl.hasError('maxlength')) return 'Delivery address is too long (max 2000 characters).';
    return 'Enter a valid delivery address.';
  }

  placeOrder(): void {
    this.submitted = true;
    this.checkoutError.set('');
    this.serverFieldErrors.set({});
    const rawAddress = (this.addressForm.controls['deliveryAddress'].value ?? '').trim();
    if (!rawAddress) {
      this.addressForm.controls['deliveryAddress'].setErrors({ required: true });
      return;
    }
    if (this.addressForm.invalid) return;

    this.submittingOrder.set(true);
    this.orderApi.checkout(rawAddress, this.cart.toCheckoutItems()).subscribe({
      next: order => {
        this.createdOrder.set(order);
        this.submittingOrder.set(false);
      },
      error: err => {
        const parsed = extractApiError(err, 'Could not create order. Please review your bag and try again.');
        this.checkoutError.set(parsed.message);
        this.serverFieldErrors.set(parsed.fieldErrors);
        this.submittingOrder.set(false);
      }
    });
  }

  submitPayment(orderId: number): void {
    this.paying.set(true);
    this.paymentError.set('');
    this.orderApi.pay(orderId, this.demoOutcome).subscribe({
      next: res => {
        this.paymentResult.set(res);
        this.createdOrder.update(curr =>
          curr ? { ...curr, orderStatus: res.orderStatus } : curr
        );
        if (res.paymentStatus === 'SUCCESS' && res.orderStatus === 'PLACED') {
          this.cart.clear();
        }
        this.paying.set(false);
        this.animatePaymentOutcome();
      },
      error: err => {
        this.paymentError.set(
          extractApiError(err, 'Payment attempt failed to process. You can try again.').message
        );
        this.paying.set(false);
      }
    });
  }

  private animatePaymentOutcome(): void {
    const el = this.paymentCardRef?.nativeElement;
    if (!el || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(
      el,
      { scale: 0.98, opacity: 0.9 },
      { scale: 1, opacity: 1, duration: 0.2, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform,opacity' }
    );
  }
}
