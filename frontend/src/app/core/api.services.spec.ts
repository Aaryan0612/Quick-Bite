import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminApiService, MenuApiService, OrderApiService } from './api.services';
import { environment } from './environment';

describe('API Services Contract Compliance', () => {
  let menuApi: MenuApiService;
  let orderApi: OrderApiService;
  let adminApi: AdminApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    menuApi = TestBed.inject(MenuApiService);
    orderApi = TestBed.inject(OrderApiService);
    adminApi = TestBed.inject(AdminApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calls public menu endpoints with optional q and categoryId params', () => {
    menuApi.restaurant().subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/public/restaurant`).flush({ name: 'QuickBite', contact: '123' });

    menuApi.categories().subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/public/categories`).flush([]);

    menuApi.items('burger', 3).subscribe();
    const req = httpMock.expectOne(
      r => r.url === `${environment.apiBaseUrl}/public/menu-items` &&
        r.params.get('q') === 'burger' &&
        r.params.get('categoryId') === '3'
    );
    req.flush([]);
  });

  it('sends only deliveryAddress and foodItemId/quantity on checkout and uses exact payment/cancel endpoints', () => {
    orderApi.checkout('Flat 12, Navi Mumbai', [{ foodItemId: 101, quantity: 2 }]).subscribe();
    const checkoutReq = httpMock.expectOne(`${environment.apiBaseUrl}/customer/orders`);
    expect(checkoutReq.request.method).toBe('POST');
    expect(checkoutReq.request.body).toEqual({
      deliveryAddress: 'Flat 12, Navi Mumbai',
      items: [{ foodItemId: 101, quantity: 2 }]
    });
    checkoutReq.flush({ orderId: 501 });

    orderApi.pay(501, 'FAILED').subscribe();
    const payReq = httpMock.expectOne(`${environment.apiBaseUrl}/customer/orders/501/payment-attempts`);
    expect(payReq.request.method).toBe('POST');
    expect(payReq.request.body).toEqual({ paymentMethod: 'TEST', demoOutcome: 'FAILED' });
    payReq.flush({});

    orderApi.cancel(501).subscribe();
    const cancelReq = httpMock.expectOne(`${environment.apiBaseUrl}/customer/orders/501/cancel`);
    expect(cancelReq.request.method).toBe('POST');
    cancelReq.flush({});
  });

  it('calls admin and delivery endpoints with exact methods and paths', () => {
    adminApi.deactivateCategory(2).subscribe();
    const catReq = httpMock.expectOne(`${environment.apiBaseUrl}/admin/categories/2/deactivate`);
    expect(catReq.request.method).toBe('PATCH');
    catReq.flush(null);

    orderApi.updateAdminStatus(501, 'CONFIRMED').subscribe();
    const statusReq = httpMock.expectOne(`${environment.apiBaseUrl}/admin/orders/501/status`);
    expect(statusReq.request.method).toBe('PATCH');
    expect(statusReq.request.body).toEqual({ status: 'CONFIRMED' });
    statusReq.flush({});

    orderApi.deliveryPartners().subscribe();
    const partnersReq = httpMock.expectOne(`${environment.apiBaseUrl}/admin/delivery-partners?available=true`);
    expect(partnersReq.request.method).toBe('GET');
    partnersReq.flush([]);

    orderApi.assignPartner(501, 22).subscribe();
    const assignReq = httpMock.expectOne(`${environment.apiBaseUrl}/admin/orders/501/assignment`);
    expect(assignReq.request.method).toBe('POST');
    expect(assignReq.request.body).toEqual({ deliveryPartnerId: 22 });
    assignReq.flush({});

    orderApi.updateDeliveryStatus(501, 'DISPATCHED').subscribe();
    const delivReq = httpMock.expectOne(`${environment.apiBaseUrl}/delivery/orders/501/status`);
    expect(delivReq.request.method).toBe('PATCH');
    expect(delivReq.request.body).toEqual({ status: 'DISPATCHED' });
    delivReq.flush({});
  });
});
