import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Category, MenuItem, Order, User, extractApiError } from '../models';
import { AdminApiService, OrderApiService } from '../core/api.services';
import { IconComponent } from '../shared/icon.component';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, IconComponent],
  template: `
    <section class="page-shell">
      <div class="page-header">
        <div>
          <h1>Kitchen operations</h1>
          <p class="muted-text">Manage paid orders, assign delivery partners and maintain the live restaurant menu.</p>
        </div>
        <button type="button" class="button button-ghost button-sm" [disabled]="loading()" (click)="load()">
          <qb-icon name="refresh" [size]="15" /> Refresh
        </button>
      </div>

      <p *ngIf="error()" class="alert error" role="alert">
        <span>{{ error() }}</span>
        <button type="button" class="text-button" (click)="load()">Retry</button>
      </p>

      <div *ngIf="loading()" class="loading-state" role="status">
        <span class="loader" aria-hidden="true"></span> Loading kitchen overview…
      </div>

      <div *ngIf="!loading()" class="ops-grid">
        <a class="panel ops-card" routerLink="/admin/orders">
          <div class="ops-card-top">
            <span class="ops-label">Paid order queue</span>
            <qb-icon name="package" [size]="20" />
          </div>
          <strong class="ops-count tabular-num">{{ orders().length }}</strong>
          <span class="ops-sub">
            {{ readyCount() }} ready for pickup · {{ placedCount() }} awaiting confirmation
          </span>
          <span class="ops-link">Open order queue <qb-icon name="arrow-right" [size]="15" /></span>
        </a>

        <a class="panel ops-card" routerLink="/admin/menu">
          <div class="ops-card-top">
            <span class="ops-label">Menu items</span>
            <qb-icon name="utensils" [size]="20" />
          </div>
          <strong class="ops-count tabular-num">{{ items().length }}</strong>
          <span class="ops-sub">Create, update prices/stock or deactivate dishes</span>
          <span class="ops-link">Manage menu <qb-icon name="arrow-right" [size]="15" /></span>
        </a>

        <a class="panel ops-card" routerLink="/admin/categories">
          <div class="ops-card-top">
            <span class="ops-label">Categories</span>
            <qb-icon name="menu" [size]="20" />
          </div>
          <strong class="ops-count tabular-num">{{ categories().length }}</strong>
          <span class="ops-sub">Organize menu sections and deactivate unused ones</span>
          <span class="ops-link">Manage categories <qb-icon name="arrow-right" [size]="15" /></span>
        </a>

        <div class="panel ops-card ops-card-static">
          <div class="ops-card-top">
            <span class="ops-label">Available partners</span>
            <qb-icon name="truck" [size]="20" />
          </div>
          <strong class="ops-count tabular-num">{{ partners().length }}</strong>
          <span class="ops-sub">Provisioned partners with no active pickup/dispatch</span>
        </div>
      </div>
    </section>
  `
})
export class AdminDashboardComponent implements OnInit {
  readonly orders = signal<Order[]>([]);
  readonly items = signal<MenuItem[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly partners = signal<User[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  constructor(
    private readonly orderApi: OrderApiService,
    private readonly adminApi: AdminApiService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      orders: this.orderApi.adminOrders(),
      items: this.adminApi.items(),
      categories: this.adminApi.categories(),
      partners: this.orderApi.deliveryPartners()
    }).subscribe({
      next: res => {
        this.orders.set(res.orders);
        this.items.set(res.items);
        this.categories.set(res.categories);
        this.partners.set(res.partners);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(extractApiError(err, 'Could not load admin dashboard.').message);
        this.loading.set(false);
      }
    });
  }

  placedCount(): number {
    return this.orders().filter(o => o.orderStatus === 'PLACED').length;
  }

  readyCount(): number {
    return this.orders().filter(o => o.orderStatus === 'READY_FOR_PICKUP').length;
  }
}
