import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  AdminStatusRequest,
  AssignmentRequest,
  Category,
  CategoryInput,
  CheckoutItemRequest,
  CheckoutRequest,
  DeliveryStatusRequest,
  DemoOutcome,
  ItemInput,
  MenuItem,
  Order,
  PaymentAttemptRequest,
  PaymentResponse,
  Restaurant,
  User
} from '../models';
import { environment } from './environment';

const API_BASE = environment.apiBaseUrl;

@Injectable({ providedIn: 'root' })
export class MenuApiService {
  constructor(private readonly http: HttpClient) {}

  restaurant() {
    return this.http.get<Restaurant>(`${API_BASE}/public/restaurant`);
  }

  categories() {
    return this.http.get<Category[]>(`${API_BASE}/public/categories`);
  }

  items(q = '', categoryId: number | null = null) {
    let params = new HttpParams();
    if (q.trim()) {
      params = params.set('q', q.trim());
    }
    if (categoryId !== null) {
      params = params.set('categoryId', categoryId);
    }
    return this.http.get<MenuItem[]>(`${API_BASE}/public/menu-items`, { params });
  }
}

@Injectable({ providedIn: 'root' })
export class OrderApiService {
  constructor(private readonly http: HttpClient) {}

  checkout(deliveryAddress: string, items: CheckoutItemRequest[]) {
    const body: CheckoutRequest = { deliveryAddress, items };
    return this.http.post<Order>(`${API_BASE}/customer/orders`, body);
  }

  pay(orderId: number, demoOutcome: DemoOutcome) {
    const body: PaymentAttemptRequest = { paymentMethod: 'TEST', demoOutcome };
    return this.http.post<PaymentResponse>(
      `${API_BASE}/customer/orders/${orderId}/payment-attempts`,
      body
    );
  }

  orders() {
    return this.http.get<Order[]>(`${API_BASE}/customer/orders`);
  }

  order(id: number) {
    return this.http.get<Order>(`${API_BASE}/customer/orders/${id}`);
  }

  cancel(id: number) {
    return this.http.post<Order>(`${API_BASE}/customer/orders/${id}/cancel`, {});
  }

  adminOrders(status = '') {
    const params = status ? new HttpParams().set('status', status) : new HttpParams();
    return this.http.get<Order[]>(`${API_BASE}/admin/orders`, { params });
  }

  updateAdminStatus(id: number, status: AdminStatusRequest['status']) {
    const body: AdminStatusRequest = { status };
    return this.http.patch<Order>(`${API_BASE}/admin/orders/${id}/status`, body);
  }

  assignPartner(id: number, deliveryPartnerId: number) {
    const body: AssignmentRequest = { deliveryPartnerId };
    return this.http.post<Order>(`${API_BASE}/admin/orders/${id}/assignment`, body);
  }

  deliveryPartners() {
    return this.http.get<User[]>(`${API_BASE}/admin/delivery-partners`, {
      params: new HttpParams().set('available', 'true')
    });
  }

  deliveryOrders() {
    return this.http.get<Order[]>(`${API_BASE}/delivery/orders`);
  }

  updateDeliveryStatus(id: number, status: DeliveryStatusRequest['status']) {
    const body: DeliveryStatusRequest = { status };
    return this.http.patch<Order>(`${API_BASE}/delivery/orders/${id}/status`, body);
  }
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  constructor(private readonly http: HttpClient) {}

  categories() {
    return this.http.get<Category[]>(`${API_BASE}/admin/categories`);
  }

  createCategory(body: CategoryInput) {
    return this.http.post<Category>(`${API_BASE}/admin/categories`, body);
  }

  updateCategory(id: number, body: CategoryInput) {
    return this.http.put<Category>(`${API_BASE}/admin/categories/${id}`, body);
  }

  deactivateCategory(id: number) {
    return this.http.patch<void>(`${API_BASE}/admin/categories/${id}/deactivate`, {});
  }

  items() {
    return this.http.get<MenuItem[]>(`${API_BASE}/admin/menu-items`);
  }

  createItem(body: ItemInput) {
    return this.http.post<MenuItem>(`${API_BASE}/admin/menu-items`, body);
  }

  updateItem(id: number, body: ItemInput) {
    return this.http.put<MenuItem>(`${API_BASE}/admin/menu-items/${id}`, body);
  }

  deactivateItem(id: number) {
    return this.http.patch<void>(`${API_BASE}/admin/menu-items/${id}/deactivate`, {});
  }
}
