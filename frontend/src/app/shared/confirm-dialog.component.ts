import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'qb-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <dialog
      #dialogEl
      class="qb-dialog"
      [attr.aria-labelledby]="titleId"
      (cancel)="onNativeCancel($event)"
      (close)="onNativeClose()"
    >
      <div class="dialog-panel">
        <h1 class="dialog-title" [id]="titleId">{{ title }}</h1>
        <p class="dialog-body">{{ message }}</p>
        <p class="dialog-note" *ngIf="note">{{ note }}</p>
        <div class="dialog-actions">
          <button
            type="button"
            class="button button-ghost"
            autofocus
            [disabled]="busy"
            (click)="cancel.emit()"
          >
            {{ cancelLabel }}
          </button>
          <button
            type="button"
            class="button"
            [ngClass]="danger ? 'button-danger' : 'button-dark'"
            [disabled]="busy"
            (click)="confirm.emit()"
          >
            {{ busy ? busyLabel : confirmLabel }}
          </button>
        </div>
      </div>
    </dialog>
  `
})
export class ConfirmDialogComponent implements OnChanges {
  @Input() open = false;
  @Input() eyebrow = '';
  @Input() title = 'Confirm action';
  @Input() message = '';
  @Input() note = '';
  @Input() confirmLabel = 'Confirm';
  @Input() cancelLabel = 'Keep';
  @Input() busyLabel = 'Working…';
  @Input() danger = false;
  @Input() busy = false;
  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  @ViewChild('dialogEl') dialogRef?: ElementRef<HTMLDialogElement>;

  readonly titleId = 'qb-dialog-' + Math.random().toString(36).slice(2, 8);

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['open']) return;
    queueMicrotask(() => this.syncDialogState());
  }

  onNativeCancel(event: Event): void {
    if (this.busy) {
      event.preventDefault();
      return;
    }
    this.cancel.emit();
  }

  onNativeClose(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (dialog) {
      dialog.returnValue = '';
    }
    if (this.open && !this.busy) {
      this.cancel.emit();
    }
  }

  private syncDialogState(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (!dialog) return;
    if (this.open && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!this.open && dialog.open) {
      dialog.returnValue = '';
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }
}
