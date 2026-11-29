import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Category, CategoryInput, extractApiError } from '../models';
import { AdminApiService } from '../core/api.services';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { IconComponent } from '../shared/icon.component';

@Component({
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ConfirmDialogComponent, IconComponent],
  template: `
    <section class="page-shell">
      <div class="page-header">
        <div>
          <h1>Category manager</h1>
          <p class="muted-text">Organize food categories for the restaurant menu or deactivate unused categories.</p>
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
            <h2>{{ editingId() ? 'Edit category #' + editingId() : 'Add category' }}</h2>
            <button *ngIf="editingId()" type="button" class="text-button" (click)="cancelEdit()">
              Cancel edit
            </button>
          </div>

          <form [formGroup]="form" (ngSubmit)="save()" novalidate>
            <div class="field-group">
              <label for="categoryName">Category name</label>
              <input id="categoryName" formControlName="categoryName" placeholder="Burgers & Sandwiches" [class.input-invalid]="showError('categoryName')" />
              <span *ngIf="showError('categoryName')" class="field-error">{{ fieldError('categoryName') }}</span>
            </div>

            <div class="field-group">
              <label for="categoryDesc">Description</label>
              <textarea id="categoryDesc" rows="3" formControlName="description" placeholder="Handcrafted patties and toasted buns" [class.input-invalid]="showError('description')"></textarea>
              <span *ngIf="showError('description')" class="field-error">{{ fieldError('description') }}</span>
            </div>

            <p *ngIf="formError()" class="alert error" role="alert">{{ formError() }}</p>

            <button type="submit" class="button button-dark full-button" [disabled]="saving()">
              {{ saving() ? 'Saving…' : editingId() ? 'Save category changes' : 'Create category' }}
            </button>
          </form>
        </div>

        <div class="panel">
          <h2>All categories ({{ categories().length }})</h2>

          <div *ngIf="loading()" class="loading-state" role="status">
            <span class="loader" aria-hidden="true"></span> Loading categories…
          </div>

          <div *ngIf="!loading() && categories().length === 0" class="empty-state">
            <p>No categories created yet.</p>
          </div>

          <div *ngIf="!loading() && categories().length > 0" tabindex="0" role="region" aria-label="Categories table" class="table-wrap">
            <table class="data-table responsive-stack">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let category of categories()" [class.row-deactivated]="deactivatedIds().has(category.id)">
                  <th scope="row" data-label="Name">
                    <strong>{{ category.name }}</strong>
                    <span *ngIf="deactivatedIds().has(category.id)" class="stock-pill stock-low">Deactivated</span>
                  </th>
                  <td data-label="Description">{{ category.description || '—' }}</td>
                  <td data-label="Actions">
                    <div class="table-actions">
                      <button type="button" class="button button-ghost button-sm" (click)="startEdit(category)">
                        <qb-icon name="edit" [size]="14" /> Edit
                      </button>
                      <button
                        type="button"
                        class="button button-ghost button-sm danger-text"
                        [disabled]="deactivatedIds().has(category.id)"
                        (click)="pendingDeactivate.set(category)"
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
      title="Deactivate category?"
      [message]="'Deactivating ' + (pendingDeactivate()?.name ?? '') + ' hides it and its items from the public menu.'"
      confirmLabel="Deactivate category"
      cancelLabel="Keep active"
      busyLabel="Deactivating…"
      [danger]="true"
      [busy]="deactivating()"
      (confirm)="confirmDeactivate()"
      (cancel)="pendingDeactivate.set(null)"
    />
  `
})
export class AdminCategoriesComponent implements OnInit {
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly deactivating = signal(false);
  readonly error = signal('');
  readonly formError = signal('');
  readonly feedback = signal('');
  readonly editingId = signal<number | null>(null);
  readonly pendingDeactivate = signal<Category | null>(null);
  readonly deactivatedIds = signal<Set<number>>(new Set());
  readonly serverFieldErrors = signal<Record<string, string>>({});

  submitted = false;
  readonly form;

  constructor(
    fb: FormBuilder,
    private readonly adminApi: AdminApiService
  ) {
    this.form = fb.group({
      categoryName: ['', [Validators.required, Validators.maxLength(100)]],
      description: ['', Validators.maxLength(500)]
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.adminApi.categories().subscribe({
      next: list => {
        this.categories.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(extractApiError(err, 'Could not load categories.').message);
        this.loading.set(false);
      }
    });
  }

  showError(field: 'categoryName' | 'description'): boolean {
    if (this.serverFieldErrors()[field]) return true;
    const ctrl = this.form.controls[field];
    return ctrl.invalid && (ctrl.touched || this.submitted);
  }

  fieldError(field: 'categoryName' | 'description'): string {
    if (this.serverFieldErrors()[field]) return this.serverFieldErrors()[field];
    const ctrl = this.form.controls[field];
    if (ctrl.hasError('required')) return 'Category name is required.';
    if (ctrl.hasError('maxlength')) return 'Exceeds maximum allowed length.';
    return 'Invalid value.';
  }

  startEdit(category: Category): void {
    this.editingId.set(category.id);
    this.submitted = false;
    this.formError.set('');
    this.serverFieldErrors.set({});
    this.form.patchValue({
      categoryName: category.name,
      description: category.description ?? ''
    });
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.submitted = false;
    this.formError.set('');
    this.serverFieldErrors.set({});
    this.form.reset({ categoryName: '', description: '' });
  }

  save(): void {
    this.submitted = true;
    this.formError.set('');
    this.feedback.set('');
    this.serverFieldErrors.set({});
    if (this.form.invalid) return;

    const raw = this.form.getRawValue();
    const payload: CategoryInput = {
      categoryName: (raw.categoryName ?? '').trim(),
      description: (raw.description ?? '').trim()
    };

    this.saving.set(true);
    const id = this.editingId();
    const request = id
      ? this.adminApi.updateCategory(id, payload)
      : this.adminApi.createCategory(payload);

    request.subscribe({
      next: saved => {
        this.saving.set(false);
        this.feedback.set(
          id ? `Updated "${saved.name}".` : `Created "${saved.name}".`
        );
        this.cancelEdit();
        this.load();
      },
      error: err => {
        const parsed = extractApiError(err, 'Could not save category.');
        this.formError.set(parsed.message);
        this.serverFieldErrors.set(parsed.fieldErrors);
        this.saving.set(false);
      }
    });
  }

  confirmDeactivate(): void {
    const category = this.pendingDeactivate();
    if (!category) return;
    this.deactivating.set(true);
    this.error.set('');
    this.feedback.set('');

    this.adminApi.deactivateCategory(category.id).subscribe({
      next: () => {
        this.deactivating.set(false);
        this.pendingDeactivate.set(null);
        this.deactivatedIds.update(set => {
          const next = new Set(set);
          next.add(category.id);
          return next;
        });
        this.feedback.set(`"${category.name}" deactivated and removed from the public menu.`);
        this.load();
      },
      error: err => {
        this.deactivating.set(false);
        this.pendingDeactivate.set(null);
        this.error.set(extractApiError(err, 'Could not deactivate category.').message);
      }
    });
  }
}
