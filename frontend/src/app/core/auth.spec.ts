import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';
import { requireRole } from './guards';
import { environment } from './environment';

describe('Auth, JWT Interceptor and Role Guards', () => {
  let auth: AuthService;
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('stores JWT and user profile on login and clears on logout', () => {
    auth.login('asha@example.com', 'a-strong-demo-password').subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush({
      accessToken: 'jwt-token-123',
      tokenType: 'Bearer',
      expiresInSeconds: 7200,
      user: { id: 12, fullName: 'Asha Patil', email: 'asha@example.com', role: 'CUSTOMER' }
    });

    expect(auth.signedIn()).toBe(true);
    expect(auth.user()?.role).toBe('CUSTOMER');
    expect(auth.token()).toBe('jwt-token-123');

    auth.logout();
    expect(auth.signedIn()).toBe(false);
    expect(localStorage.getItem('quickbite.session')).toBeNull();
  });

  it('attaches Bearer token only to API requests and logs out on 401', () => {
    localStorage.setItem(
      'quickbite.session',
      JSON.stringify({
        accessToken: 'demo-jwt',
        tokenType: 'Bearer',
        expiresInSeconds: 7200,
        user: { id: 12, fullName: 'Asha', email: 'asha@example.com', role: 'CUSTOMER' }
      })
    );
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    http.get('https://example.org/other').subscribe();
    const extReq = httpMock.expectOne('https://example.org/other');
    expect(extReq.request.headers.has('Authorization')).toBe(false);
    extReq.flush({});

    http.get(`${environment.apiBaseUrl}/customer/orders`).subscribe({ error: () => {} });
    const apiReq = httpMock.expectOne(`${environment.apiBaseUrl}/customer/orders`);
    expect(apiReq.request.headers.get('Authorization')).toBe('Bearer demo-jwt');
    apiReq.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(auth.signedIn()).toBe(false);
    expect(navSpy).toHaveBeenCalledWith(['/login'], expect.any(Object));
  });

  it('enforces role boundaries in requireRole guard', () => {
    const route = {} as ActivatedRouteSnapshot;
    const state = { url: '/admin/orders' } as RouterStateSnapshot;

    // Guest redirected to /login
    const guestResult = TestBed.runInInjectionContext(() => requireRole('RESTAURANT_ADMIN')(route, state));
    expect(guestResult instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(guestResult as UrlTree)).toContain('/login');

    // Customer trying to open admin route redirected to /
    auth.login('asha@example.com', 'password123456').subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      accessToken: 'token',
      tokenType: 'Bearer',
      expiresInSeconds: 7200,
      user: { id: 1, fullName: 'Asha', email: 'asha@example.com', role: 'CUSTOMER' }
    });

    const wrongRoleResult = TestBed.runInInjectionContext(() => requireRole('RESTAURANT_ADMIN')(route, state));
    expect(router.serializeUrl(wrongRoleResult as UrlTree)).toBe('/');

    const allowedResult = TestBed.runInInjectionContext(() => requireRole('CUSTOMER')(route, state));
    expect(allowedResult).toBe(true);
  });
});
