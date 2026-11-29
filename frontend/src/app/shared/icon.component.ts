import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export type IconName =
  | 'search'
  | 'bag'
  | 'clock'
  | 'phone'
  | 'spark'
  | 'check'
  | 'close'
  | 'arrow-right'
  | 'arrow-left'
  | 'refresh'
  | 'plus'
  | 'minus'
  | 'trash'
  | 'edit'
  | 'menu'
  | 'truck'
  | 'utensils'
  | 'package'
  | 'alert';

@Component({
  selector: 'qb-icon',
  standalone: true,
  imports: [CommonModule],
  template: `
    <svg
      class="qb-icon"
      [attr.width]="size"
      [attr.height]="size"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <ng-container [ngSwitch]="name">
        <ng-container *ngSwitchCase="'search'">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </ng-container>
        <ng-container *ngSwitchCase="'bag'">
          <path d="M6 8h12l1 12H5L6 8Z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
        </ng-container>
        <ng-container *ngSwitchCase="'clock'">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </ng-container>
        <ng-container *ngSwitchCase="'phone'">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.33 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />
        </ng-container>
        <ng-container *ngSwitchCase="'spark'">
          <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
        </ng-container>
        <ng-container *ngSwitchCase="'check'">
          <path d="M20 6 9 17l-5-5" />
        </ng-container>
        <ng-container *ngSwitchCase="'close'">
          <path d="M18 6 6 18M6 6l12 12" />
        </ng-container>
        <ng-container *ngSwitchCase="'arrow-right'">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </ng-container>
        <ng-container *ngSwitchCase="'arrow-left'">
          <path d="M19 12H5M11 6l-6 6 6 6" />
        </ng-container>
        <ng-container *ngSwitchCase="'refresh'">
          <path d="M3 12a9 9 0 0 1 15.36-6.36L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-15.36 6.36L3 16" />
          <path d="M3 21v-5h5" />
        </ng-container>
        <ng-container *ngSwitchCase="'plus'">
          <path d="M12 5v14M5 12h14" />
        </ng-container>
        <ng-container *ngSwitchCase="'minus'">
          <path d="M5 12h14" />
        </ng-container>
        <ng-container *ngSwitchCase="'trash'">
          <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
          <path d="M10 11v6M14 11v6" />
        </ng-container>
        <ng-container *ngSwitchCase="'edit'">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
        </ng-container>
        <ng-container *ngSwitchCase="'menu'">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </ng-container>
        <ng-container *ngSwitchCase="'truck'">
          <path d="M1 4h14v11H1zM15 8h4l3 3v4h-7V8Z" />
          <circle cx="5.5" cy="17.5" r="2.5" />
          <circle cx="18.5" cy="17.5" r="2.5" />
        </ng-container>
        <ng-container *ngSwitchCase="'utensils'">
          <path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M16 3v7c0 2 2 3 2 5v6" />
        </ng-container>
        <ng-container *ngSwitchCase="'package'">
          <path d="m12 2 9 4.5v11L12 22l-9-4.5v-11L12 2Z" />
          <path d="M12 12 3 7.5M12 12l9-4.5M12 12v10" />
        </ng-container>
        <ng-container *ngSwitchCase="'alert'">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5M12 16h.01" />
        </ng-container>
      </ng-container>
    </svg>
  `,
  styles: [`:host { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }`]
})
export class IconComponent {
  @Input({ required: true }) name!: IconName;
  @Input() size = 18;
}
