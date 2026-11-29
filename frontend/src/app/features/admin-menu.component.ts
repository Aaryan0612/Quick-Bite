import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Category, ItemInput, MenuItem, extractApiError } from '../models';
import { AdminApiService } from '../core/api.services';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { IconComponent } from '../shared/icon.component';
import { FoodPhotoComponent } from '../shared/food-photo.component';

@Component({
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ConfirmDialogComponent, IconComponent, FoodPhotoComponent],
  template: `
    <section class="page-shell">
      <div class="page-header">
        <div>
          <h1>Menu manager</h1>
          <p class="muted-text">Add new dishes, update prices and stock quantities, or deactivate items from the public menu.</p>
        </div>
        <button type="button" class="button button-ghost button-sm" [disabled]="loading()" (click)="load()">
          <qb-icon name="refresh" [size]="15" /> Refresh
        </button>
      </div>

      <p *ngIf="feedback()" class="alert success" role="status">{{ feedback() }}</p>
      <p *ngIf="error()" class="alert error" role="alert">{{ error() }}</p>

      <div class="two-col-layout admin-split">
        <div class="panel">
          <div class="order-head-row">
            <h2>{{ editingId() ? 'Edit menu item #' + editingId() : 'Add menu item' }}</h2>
            <button *ngIf="editingId()" type="button" class="text-button" (click)="cancelEdit()">
              Cancel edit
            </button>
          </div>

          <form [formGroup]="form" (ngSubmit)="save()" novalidate>
            <div class="field-group">
              <label for="itemCategory">Category</label>
              <select id="itemCategory" formControlName="categoryId" [class.input-invalid]="showError('categoryId')">
                <option value="">Select category…</option>
                <option *ngFor="let cat of categories()" [value]="cat.id">{{ cat.name }}</option>
              </select>
              <span *ngIf="showError('categoryId')" class="field-error">{{ fieldError('categoryId') }}</span>
            </div>

            <div class="field-group">
              <label for="itemName">Dish name</label>
              <input id="itemName" formControlName="itemName" placeholder="Classic Burger" [class.input-invalid]="showError('itemName')" />
              <span *ngIf="showError('itemName')" class="field-error">{{ fieldError('itemName') }}</span>
            </div>

            <div class="field-group">
              <label for="itemDesc">Description</label>
              <textarea id="itemDesc" rows="2" formControlName="description" placeholder="Grilled patty with lettuce and house sauce" [class.input-invalid]="showError('description')"></textarea>
              <span *ngIf="showError('description')" class="field-error">{{ fieldError('description') }}</span>
            </div>

            <div class="form-two-col">
              <div class="field-group">
                <label for="itemPrice">Price (INR)</label>
                <input id="itemPrice" type="number" step="0.01" min="0" formControlName="price" [class.input-invalid]="showError('price')" />
                <span *ngIf="showError('price')" class="field-error">{{ fieldError('price') }}</span>
              </div>

              <div class="field-group">
                <label for="itemStock">Stock quantity</label>
                <input id="itemStock" type="number" step="1" min="0" formControlName="stockQuantity" [class.input-invalid]="showError('stockQuantity')" />
                <span *ngIf="showError('stockQuantity')" class="field-error">{{ fieldError('stockQuantity') }}</span>
              </div>
            </div>

            <label class="checkbox-row">
              <input type="checkbox" formControlName="isAvailable" />
              <span>Available for customer ordering</span>
            </label>

            <p *ngIf="formError()" class="alert error" role="alert">{{ formError() }}</p>

            <button type="submit" class="button button-dark full-button" [disabled]="saving()">
              {{ saving() ? 'Saving…' : editingId() ? 'Save item changes' : 'Create menu item' }}
            </button>
          </form>
        </div>

        <div class="panel">
          <h2>All dishes ({{ items().length }})</h2>

          <div *ngIf="loading()" class="loading-state" role="status">
            <span class="loader" aria-hidden="true"></span> Loading menu items…
          </div>

          <div *ngIf="!loading() && items().length === 0" class="empty-state">
            <p>No menu items found. Create your first dish using the form.</p>
          </div>

          <div *ngIf="!loading() && items().length > 0" tabindex="0" role="region" aria-label="Menu items table" class="table-wrap">
            <table class="data-table responsive-stack">
              <thead>
                <tr>
                  <th>Dish</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of items()" [class.row-deactivated]="deactivatedIds().has(item.id)">
                  <th scope="row" data-label="Dish">
                    <div class="table-dish-cell">
                      <div class="tiny-thumb">
                        <qb-food-photo [itemName]="item.itemName" [categoryName]="item.categoryName" ratio="1/1" />
                      </div>
                      <div>
                        <strong>{{ item.itemName }}</strong>
                        <div class="muted-text table-sub" *ngIf="item.description">{{ item.description }}</div>
                      </div>
                    </div>
                  </th>
                  <td data-label="Category">{{ item.categoryName }}</td>
                  <td data-label="Price" class="tabular-num">₹{{ item.price | number: '1.2-2' }}</td>
                  <td data-label="Stock" class="tabular-num">{{ item.stockQuantity }}</td>
                  <td data-label="Status">
                    <span class="stock-pill" [class.stock-low]="!item.available || deactivatedIds().has(item.id)">
                      {{ deactivatedIds().has(item.id) ? 'Deactivated' : item.available ? 'Available' : 'Hidden' }}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div class="table-actions">
                      <button type="button" class="button button-ghost button-sm" (click)="startEdit(item)">
                        <qb-icon name="edit" [size]="14" /> Edit
                      </button>
                      <button
                        type="button"
                        class="button button-ghost button-sm danger-text"
                        [disabled]="deactivatedIds().has(item.id)"
                        (click)="promptDeactivate(item)"
                      >
                        Deactivate
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <qb-confirm-dialog
      [open]="pendingDeactivate() !== null"
      title="Deactivate menu item?"
      [message]="'Deactivating ' + (pendingDeactivate()?.itemName ?? '') + ' removes it from the public customer menu.'"
      confirmLabel="Deactivate item"
      cancelLabel="Keep active"
      busyLabel="Deactivating…"
      [danger]="true"
      [busy]="deactivating()"
      (confirm)="confirmDeactivate()"
      (cancel)="pendingDeactivate.set(null)"
    />
  `
})
export class AdminMenuComponent implements OnInit {
  readonly items = signal<MenuItem[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly deactivating = signal(false);
  readonly error = signal('');
  readonly formError = signal('');
  readonly feedback = signal('');
  readonly editingId = signal<number | null>(null);
  readonly pendingDeactivate = signal<MenuItem | null>(null);
  readonly deactivatedIds = signal<Set<number>>(new Set());
  readonly serverFieldErrors = signal<Record<string, string>>({});

  submitted = false;
  readonly form;

  constructor(
    fb: FormBuilder,
    private readonly adminApi: AdminApiService
  ) {
    this.form = fb.group({
      categoryId: ['', Validators.required],
      itemName: ['', [Validators.required, Validators.maxLength(140)]],
      description: ['', Validators.maxLength(1000)],
      price: [0, [Validators.required, Validators.min(0)]],
      stockQuantity: [10, [Validators.required, Validators.min(0)]],
      isAvailable: [true]
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.adminApi.categories().subscribe({
      next: cats => this.categories.set(cats),
      error: err => this.error.set(extractApiError(err, 'Could not load categories.').message)
    });
    this.adminApi.items().subscribe({
      next: list => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(extractApiError(err, 'Could not load menu items.').message);
        this.loading.set(false);
      }
    });
  }

  showError(field: 'categoryId' | 'itemName' | 'description' | 'price' | 'stockQuantity'): boolean {
    if (this.serverFieldErrors()[field]) return true;
    const ctrl = this.form.controls[field];
    return ctrl.invalid && (ctrl.touched || this.submitted);
  }

  fieldError(field: 'categoryId' | 'itemName' | 'description' | 'price' | 'stockQuantity'): string {
    if (this.serverFieldErrors()[field]) return this.serverFieldErrors()[field];
    const ctrl = this.form.controls[field];
    if (ctrl.hasError('required')) return 'This field is required.';
    if (ctrl.hasError('min')) return 'Value must be 0 or greater.';
    if (ctrl.hasError('maxlength')) return 'Exceeds maximum allowed length.';
    return 'Invalid value.';
  }

  startEdit(item: MenuItem): void {
    this.editingId.set(item.id);
    this.submitted = false;
    this.formError.set('');
    this.serverFieldErrors.set({});
    this.form.patchValue({
      categoryId: String(item.categoryId),
      itemName: item.itemName,
      description: item.description ?? '',
      price: item.price,
      stockQuantity: item.stockQuantity,
      isAvailable: item.available
    });
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.submitted = false;
    this.formError.set('');
    this.serverFieldErrors.set({});
    this.form.reset({
      categoryId: '',
      itemName: '',
      description: '',
      price: 0,
      stockQuantity: 10,
      isAvailable: true
    });
  }

  save(): void {
    this.submitted = true;
    this.formError.set('');
    this.feedback.set('');
    this.serverFieldErrors.set({});
    if (this.form.invalid) return;

    const raw = this.form.getRawValue();
    const payload: ItemInput = {
      categoryId: Number(raw.categoryId),
      itemName: (raw.itemName ?? '').trim(),
      description: (raw.description ?? '').trim(),
      price: Number(raw.price),
      stockQuantity: Math.floor(Number(raw.stockQuantity)),
      isAvailable: Boolean(raw.isAvailable)
    };

    this.saving.set(true);
    const id = this.editingId();
    const request = id
      ? this.adminApi.updateItem(id, payload)
      : this.adminApi.createItem(payload);

    request.subscribe({
      next: saved => {
        this.saving.set(false);
        this.feedback.set(
          id ? `Updated "${saved.itemName}".` : `Created "${saved.itemName}".`
        );
        this.cancelEdit();
        this.load();
      },
      error: err => {
        const parsed = extractApiError(err, 'Could not save menu item.');
        this.formError.set(parsed.message);
        this.serverFieldErrors.set(parsed.fieldErrors);
        this.saving.set(false);
      }
    });
  }

  promptDeactivate(item: MenuItem): void {
    this.pendingDeactivate.set(item);
  }

  confirmDeactivate(): void {
    const item = this.pendingDeactivate();
    if (!item) return;
    this.deactivating.set(true);
    this.error.set('');
    this.feedback.set('');

    this.adminApi.deactivateItem(item.id).subscribe({
      next: () => {
        this.deactivating.set(false);
        this.pendingDeactivate.set(null);
        this.deactivatedIds.update(set => {
          const next = new Set(set);
          next.add(item.id);
          return next;
        });
        this.feedback.set(`"${item.itemName}" deactivated and removed from the public menu.`);
        this.load();
      },
      error: err => {
        this.deactivating.set(false);
        this.pendingDeactivate.set(null);
        this.error.set(extractApiError(err, 'Could not deactivate item.').message);
      }
    });
  }
}
