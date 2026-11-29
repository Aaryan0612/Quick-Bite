import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { HomeComponent } from './home.component';
import { CheckoutComponent } from './checkout.component';
import { CustomerOrderDetailComponent } from './customer-order-detail.component';
import { AdminOrdersComponent } from './admin-orders.component';
import { DeliveryOrderDetailComponent } from './delivery-order-detail.component';
import { CartService } from '../core/cart.service';
import { AuthService } from '../core/auth.service';
import { MenuItem, Order } from '../models';
import { environment } from '../core/environment';

describe('QuickBite Primary User Journeys', () => {
  const sampleItem: MenuItem = {
    id: 101,
    categoryId: 1,
    categoryName: 'Burgers',
    itemName: 'Classic Burger',
    description: 'Patty and sauce',
    price: 150,
    stockQuantity: 10,
    available: true
  };

  const pendingOrder: Order = {
    orderId: 501,
    customerId: 12,
    deliveryPartnerId: null,
    deliveryAddress: 'Flat 12, Example Road',
    orderDate: '2026-11-30T10:00:00Z',
    orderStatus: 'PENDING_PAYMENT',
    currency: 'INR',
    totalAmount: 300,
    items: [{ foodItemId: 101, itemName: 'Classic Burger', quantity: 2, unitPrice: 150, lineTotal: 300 }],
    paymentAttempts: []
  };

  function setup(routeId?: string) {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        ...(routeId
          ? [{ provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: routeId })) } }]
          : [])
      ]
    });
    return {
      httpMock: TestBed.inject(HttpTestingController),
      cart: TestBed.inject(CartService),
      auth: TestBed.inject(AuthService)
    };
  }

  afterEach(() => {
    localStorage.clear();
  });

  it('prompts Guest instead of adding to bag on HomeComponent, and allows Customer to add', () => {
    const { httpMock, cart, auth } = setup();
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/public/restaurant`).flush({ name: 'QuickBite', contact: '123' });
    httpMock.expectOne(`${environment.apiBaseUrl}/public/categories`).flush([]);
    httpMock.expectOne(`${environment.apiBaseUrl}/public/menu-items`).flush([sampleItem]);

    fixture.componentInstance.add(sampleItem);
    expect(fixture.componentInstance.guestPrompt()).toBe(true);
    expect(cart.count()).toBe(0);

    auth.user.set({ id: 12, fullName: 'Asha', email: 'asha@example.com', role: 'CUSTOMER' });
    auth.token.set('jwt');
    fixture.componentInstance.add(sampleItem);
    expect(cart.count()).toBe(1);
    cart.openDrawer();
    expect(cart.drawerOpen()).toBe(true);
    cart.closeDrawer();
    expect(cart.drawerOpen()).toBe(false);
    httpMock.verify();
  });

  it('CheckoutComponent preserves cart on FAILED payment and clears cart only on SUCCESS', () => {
    const { httpMock, cart } = setup();
    cart.add(sampleItem);
    const fixture = TestBed.createComponent(CheckoutComponent);
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiBaseUrl}/public/menu-items`).flush([sampleItem]);

    const comp = fixture.componentInstance;
    comp.addressForm.controls['deliveryAddress'].setValue('Flat 12, Example Road');
    comp.placeOrder();

    const checkoutReq = httpMock.expectOne(`${environment.apiBaseUrl}/customer/orders`);
    expect(checkoutReq.request.body).toEqual({
      deliveryAddress: 'Flat 12, Example Road',
      items: [{ foodItemId: 101, quantity: 1 }]
    });
    checkoutReq.flush(pendingOrder);
    expect(comp.createdOrder()?.totalAmount).toBe(300);

    comp.demoOutcome = 'FAILED';
    comp.submitPayment(501);
    httpMock.expectOne(`${environment.apiBaseUrl}/customer/orders/501/payment-attempts`).flush({
      orderId: 501,
      orderStatus: 'PENDING_PAYMENT',
      paymentAttemptId: 9001,
      paymentStatus: 'FAILED',
      transactionReference: 'MOCK-501-9001',
      message: 'Payment failed. You can retry this order.'
    });
    expect(comp.createdOrder()?.orderStatus).toBe('PENDING_PAYMENT');
    expect(cart.count()).toBe(1);

    comp.demoOutcome = 'SUCCESS';
    comp.submitPayment(501);
    httpMock.expectOne(`${environment.apiBaseUrl}/customer/orders/501/payment-attempts`).flush({
      orderId: 501,
      orderStatus: 'PLACED',
      paymentAttemptId: 9002,
      paymentStatus: 'SUCCESS',
      transactionReference: 'MOCK-501-9002',
      message: 'Payment verified. Your order is placed.'
    });
    expect(comp.createdOrder()?.orderStatus).toBe('PLACED');
    expect(cart.count()).toBe(0);
    httpMock.verify();
  });

  it('CustomerOrderDetailComponent permits cancellation only for PLACED/CONFIRMED', () => {
    const { httpMock } = setup('501');
    const fixture = TestBed.createComponent(CustomerOrderDetailComponent);
    fixture.detectChanges();

    const placedOrder: Order = { ...pendingOrder, orderStatus: 'PLACED' };
    httpMock.expectOne(`${environment.apiBaseUrl}/customer/orders/501`).flush(placedOrder);
    expect(fixture.componentInstance.canCancel(placedOrder)).toBe(true);

    const preparingOrder: Order = { ...pendingOrder, orderStatus: 'PREPARING' };
    expect(fixture.componentInstance.canCancel(preparingOrder)).toBe(false);

    fixture.componentInstance.performCancel();
    httpMock.expectOne(`${environment.apiBaseUrl}/customer/orders/501/cancel`).flush({
      ...placedOrder,
      orderStatus: 'CANCELLED'
    });
    expect(fixture.componentInstance.order()?.orderStatus).toBe('CANCELLED');
    httpMock.verify();
  });

  it('AdminOrdersComponent advances statuses and exposes partner assignment only at READY_FOR_PICKUP', () => {
    const { httpMock } = setup();
    const fixture = TestBed.createComponent(AdminOrdersComponent);
    fixture.detectChanges();

    const readyOrder: Order = { ...pendingOrder, orderStatus: 'READY_FOR_PICKUP' };
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/orders`).flush([readyOrder]);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/delivery-partners?available=true`).flush([
      { id: 22, fullName: 'Ravi Rider', email: 'ravi@quickbite.local', role: 'DELIVERY_PARTNER' }
    ]);

    expect(fixture.componentInstance.nextStatus('PLACED')?.status).toBe('CONFIRMED');
    expect(fixture.componentInstance.nextStatus('READY_FOR_PICKUP')).toBeNull();

    fixture.componentInstance.selectedPartner[501] = 22;
    fixture.componentInstance.assign(501);
    const assignReq = httpMock.expectOne(`${environment.apiBaseUrl}/admin/orders/501/assignment`);
    expect(assignReq.request.body).toEqual({ deliveryPartnerId: 22 });
    assignReq.flush({ ...readyOrder, deliveryPartnerId: 22 });

    httpMock.expectOne(`${environment.apiBaseUrl}/admin/orders`).flush([{ ...readyOrder, deliveryPartnerId: 22 }]);
    httpMock.expectOne(`${environment.apiBaseUrl}/admin/delivery-partners?available=true`).flush([]);
    httpMock.verify();
  });

  it('DeliveryOrderDetailComponent advances READY_FOR_PICKUP -> DISPATCHED -> DELIVERED', () => {
    const { httpMock } = setup('501');
    const fixture = TestBed.createComponent(DeliveryOrderDetailComponent);
    fixture.detectChanges();

    const assignedOrder: Order = { ...pendingOrder, orderStatus: 'READY_FOR_PICKUP', deliveryPartnerId: 22 };
    httpMock.expectOne(`${environment.apiBaseUrl}/delivery/orders`).flush([assignedOrder]);
    expect(fixture.componentInstance.order()?.orderStatus).toBe('READY_FOR_PICKUP');

    fixture.componentInstance.updateStatus('DISPATCHED');
    const req1 = httpMock.expectOne(`${environment.apiBaseUrl}/delivery/orders/501/status`);
    expect(req1.request.body).toEqual({ status: 'DISPATCHED' });
    req1.flush({ ...assignedOrder, orderStatus: 'DISPATCHED' });
    expect(fixture.componentInstance.order()?.orderStatus).toBe('DISPATCHED');

    fixture.componentInstance.updateStatus('DELIVERED');
    const req2 = httpMock.expectOne(`${environment.apiBaseUrl}/delivery/orders/501/status`);
    expect(req2.request.body).toEqual({ status: 'DELIVERED' });
    req2.flush({ ...assignedOrder, orderStatus: 'DELIVERED' });
    expect(fixture.componentInstance.order()?.orderStatus).toBe('DELIVERED');
    httpMock.verify();
  });
});
