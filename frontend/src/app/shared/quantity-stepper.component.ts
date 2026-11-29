import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'qb-quantity-stepper',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="stepper" role="group" [attr.aria-label]="label">
      <button
        type="button"
        class="stepper-btn"
        [disabled]="disabled || value <= min"
        (click)="decrement()"
        [attr.aria-label]="'Decrease ' + label"
      >
        −
      </button>
      <span class="stepper-value" aria-live="polite">{{ value }}</span>
      <button
        type="button"
        class="stepper-btn"
        [disabled]="disabled || value >= max"
        (click)="increment()"
        [attr.aria-label]="'Increase ' + label"
      >
        +
      </button>
    </div>
  `
})
export class QuantityStepperComponent {
  @Input() value = 1;
  @Input() min = 1;
  @Input() max = 99;
  @Input() disabled = false;
  @Input() label = 'quantity';
  @Output() valueChange = new EventEmitter<number>();

  decrement(): void {
    if (this.value > this.min) {
      this.valueChange.emit(this.value - 1);
    }
  }

  increment(): void {
    if (this.value < this.max) {
      this.valueChange.emit(this.value + 1);
    }
  }
}
