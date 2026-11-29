import { AfterViewInit, Component, ElementRef, Input, OnChanges, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FoodImageService } from '../core/food-image.service';

@Component({
  selector: 'qb-food-photo',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="food-photo-frame"
      [class.ratio-portrait]="ratio === '4/5'"
      [class.ratio-square]="ratio === '1/1'"
      [class.ratio-wide]="ratio === '16/9'"
      [class.is-loaded]="loaded()"
    >
      <div class="photo-skeleton" *ngIf="!loaded()" aria-hidden="true"></div>
      <img
        #imgEl
        [src]="resolvedSrc()"
        [alt]="resolvedAlt()"
        [attr.loading]="priority ? 'eager' : null"
        [attr.fetchpriority]="priority ? 'high' : null"
        decoding="async"
        (load)="onLoad()"
        (error)="onError()"
      />
    </div>
  `,
  styles: [`:host { display: block; width: 100%; min-width: 0; }`]
})
export class FoodPhotoComponent implements OnChanges, AfterViewInit {
  @Input() itemName = '';
  @Input() categoryName = '';
  @Input() srcOverride = '';
  @Input() altOverride = '';
  @Input() ratio: '4/5' | '4/3' | '1/1' | '16/9' = '4/5';
  @Input() priority = false;

  @ViewChild('imgEl') imgRef?: ElementRef<HTMLImageElement>;

  readonly loaded = signal(false);
  readonly failed = signal(false);

  constructor(private readonly foodImages: FoodImageService) {}

  ngOnChanges(): void {
    this.failed.set(false);
    this.syncCompleteState();
  }

  ngAfterViewInit(): void {
    this.syncCompleteState();
  }

  resolvedSrc(): string {
    if (this.failed()) {
      return this.foodImages.fallbackSrc;
    }
    if (this.srcOverride) {
      return this.srcOverride;
    }
    return this.foodImages.forDish(this.itemName, this.categoryName).src;
  }

  resolvedAlt(): string {
    if (this.altOverride) {
      return this.altOverride;
    }
    return this.foodImages.forDish(this.itemName, this.categoryName).alt;
  }

  onLoad(): void {
    this.loaded.set(true);
  }

  onError(): void {
    if (!this.failed()) {
      this.failed.set(true);
    }
    this.loaded.set(true);
  }

  private syncCompleteState(): void {
    const el = this.imgRef?.nativeElement;
    if (el && el.complete && el.naturalWidth > 0) {
      this.loaded.set(true);
    }
  }
}
