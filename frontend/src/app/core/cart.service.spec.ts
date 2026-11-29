import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CartService } from './cart.service';
import { MenuItem } from '../models';
import { environment } from './environment';

describe('CartService', () => {
  let service: CartService;
  let httpMock: HttpTestingController;

  const burger: MenuItem = {
    id: 101,
    categoryId: 1,
    categoryName: 'Burgers',
    itemName: 'Classic Burger',
    description: 'Patty and sauce',
    price: 150,
    stockQuantity: 3,
    available: true
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(CartService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('persists only foodItemId and quantity in localStorage without prices or totals', () => {
    service.add(burger);
    service.add(burger);

    const raw = localStorage.getItem('quickbite.cart');
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw!) as Array<Record<string, unknown>>;
    expect(parsed).toEqual([{ foodItemId: 101, quantity: 2 }]);
    expect(parsed[0]['price']).toBeUndefined();
    expect(parsed[0]['totalAmount']).toBeUndefined();
    expect(service.count()).toBe(2);
    expect(service.estimatedSubtotal()).toBe(300);
  });

  it('clamps quantity to stockQuantity and supports decrement/remove/clear', () => {
    service.add(burger);
    service.quantity(101, 10);
    expect(service.quantityFor(101)).toBe(3);

    service.decrement(101);
    expect(service.quantityFor(101)).toBe(2);

    service.clear();
    expect(service.count()).toBe(0);
    expect(service.entries()).toEqual([]);
  });

  it('hydrates live menu prices and flags unavailable entries', () => {
    localStorage.setItem('quickbite.cart', JSON.stringify([{ foodItemId: 101, quantity: 1 }, { foodItemId: 999, quantity: 1 }]));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(CartService);
    httpMock = TestBed.inject(HttpTestingController);

    service.loadMenuForCart();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/public/menu-items`);
    req.flush([burger]);

    expect(service.items().length).toBe(1);
    expect(service.estimatedSubtotal()).toBe(150);
    expect(service.unavailableEntries()).toEqual([{ foodItemId: 999, quantity: 1 }]);
  });
});
