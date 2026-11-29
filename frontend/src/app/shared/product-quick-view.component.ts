import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MenuItem } from '../models';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { FoodImageService } from '../core/food-image.service';
import { FoodPhotoComponent } from './food-photo.component';
import { QuantityStepperComponent } from './quantity-stepper.component';
import { IconComponent } from './icon.component';

@Component({
  selector: 'qb-product-quick-view',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FoodPhotoComponent,
    QuantityStepperComponent,
    IconComponent
  ],
  template: `
    <dialog
      #dialogEl
      class="qb-dialog qb-quickview-dialog"
      tabindex="-1"
      [attr.aria-labelledby]="item ? 'qv-title-' + item.id : null"
      (cancel)="close.emit()"
      (close)="onNativeClose()"
      (click)="onBackdropClick($event)"
    >
      <div class="quickview-panel" *ngIf="item as dish">
        <button
          type="button"
          class="quickview-close"
          aria-label="Close dish quick view"
          (click)="close.emit()"
        >
          <qb-icon name="close" [size]="18" />
        </button>

        <div class="quickview-grid">
          <div class="quickview-photo">
            <qb-food-photo
              [itemName]="dish.itemName"
              [categoryName]="dish.categoryName"
              ratio="4/5"
              [priority]="true"
            />
          </div>

          <div class="quickview-body">
            <div class="quickview-tags">
              <span class="category-tag">{{ dish.categoryName }}</span>
              <span class="veg-dot" *ngIf="foodImages.isVegFriendly(dish)">VEG</span>
            </div>

            <h1 class="quickview-title" [id]="'qv-title-' + dish.id">{{ dish.itemName }}</h1>
            <p class="quickview-desc">
              {{ dish.description || 'Prepared fresh to order in the QuickBite kitchen.' }}
            </p>

            <div class="quickview-meta">
              <strong class="quickview-price tabular-num">₹{{ dish.price | number: '1.2-2' }}</strong>
              <span class="stock-pill" [class.stock-low]="!dish.available || dish.stockQuantity <= 5">
                {{ dish.available && dish.stockQuantity > 0 ? dish.stockQuantity + ' in stock' : 'Unavailable' }}
              </span>
            </div>

            <div class="quickview-actions" *ngIf="auth.user()?.role === 'CUSTOMER'">
              <qb-quantity-stepper
                [value]="qty()"
                [min]="1"
                [max]="Math.max(1, dish.stockQuantity)"
                [label]="dish.itemName"
                (valueChange)="qty.set($event)"
              />
              <button
                type="button"
                class="button button-tomato"
                [disabled]="!dish.available || dish.stockQuantity <= 0"
                (click)="addToBag(dish)"
              >
                <qb-icon name="bag" [size]="16" />
                Add to bag · ₹{{ dish.price * qty() | number: '1.2-2' }}
              </button>
            </div>

            <div class="quickview-guest" *ngIf="!auth.signedIn()">
              <p class="muted-text">Sign in or create a Customer account to add this dish to your bag.</p>
              <div class="prompt-actions">
                <a class="button button-tomato button-sm" routerLink="/login" [queryParams]="{ returnUrl: '/menu' }" (click)="close.emit()">
                  Sign in
                </a>
                <a class="button button-ghost button-sm" routerLink="/register" [queryParams]="{ returnUrl: '/menu' }" (click)="close.emit()">
                  Create account
                </a>
              </div>
            </div>

            <p class="muted-text" *ngIf="auth.signedIn() && auth.user()?.role !== 'CUSTOMER'">
              Ordering is restricted to Customer accounts.
            </p>
          </div>
        </div>
      </div>
    </dialog>
  `
})
export class ProductQuickViewComponent implements OnChanges {
  protected readonly Math = Math;

  @Input() item: MenuItem | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() added = new EventEmitter<MenuItem>();

  @ViewChild('dialogEl') dialogRef?: ElementRef<HTMLDialogElement>;

  readonly qty = signal(1);

  constructor(
    readonly auth: AuthService,
    private readonly cart: CartService,
    readonly foodImages: FoodImageService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['item']) {
      this.qty.set(1);
      queueMicrotask(() => this.syncDialog());
    }
  }

  addToBag(dish: MenuItem): void {
    this.cart.add(dish, this.qty());
    this.added.emit(dish);
    this.close.emit();
    this.cart.openDrawer();
  }

  onNativeClose(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (dialog) {
      dialog.returnValue = '';
    }
    if (this.item) {
      this.close.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === this.dialogRef?.nativeElement) {
      this.close.emit();
    }
  }

  private syncDialog(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (!dialog) return;
    if (this.item && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!this.item && dialog.open) {
      dialog.returnValue = '';
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }
}
