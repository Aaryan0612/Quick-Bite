import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ORDER_STATUS_LABELS,
  OrderStatus,
  PAYMENT_STATUS_LABELS,
  PaymentStatus
} from '../models';

@Component({
  selector: 'qb-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="status-badge" [ngClass]="'badge-' + status.toLowerCase()" [attr.title]="status">
      <span class="badge-label">{{ label }}</span>
    </span>
  `
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: OrderStatus | PaymentStatus | string;
  @Input() kind: 'order' | 'payment' = 'order';

  get label(): string {
    if (this.kind === 'payment') {
      return PAYMENT_STATUS_LABELS[this.status as PaymentStatus] ?? this.status;
    }
    return ORDER_STATUS_LABELS[this.status as OrderStatus] ?? this.status;
  }
}
