import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { AuthResponse, LoginRequest, RegisterRequest, Role, User } from '../models';
import { environment } from './environment';

const SESSION_KEY = 'quickbite.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly stored = this.readSession();
  readonly user = signal<User | null>(this.stored?.user ?? null);
  readonly token = signal<string | null>(this.stored?.accessToken ?? null);
  readonly signedIn = computed(() => this.user() !== null && this.token() !== null);
  readonly role = computed(() => this.user()?.role ?? null);

  constructor(private readonly http: HttpClient) {}

  login(email: string, password: string) {
    const body: LoginRequest = { email, password };
    return this.http
      .post<AuthResponse>(`${environment.apiBaseUrl}/auth/login`, body)
      .pipe(tap(value => this.accept(value)));
  }

  register(fullName: string, email: string, phone: string, password: string) {
    const body: RegisterRequest = { fullName, email, phone, password };
    return this.http
      .post<AuthResponse>(`${environment.apiBaseUrl}/auth/register`, body)
      .pipe(tap(value => this.accept(value)));
  }

  me() {
    return this.http.get<User>(`${environment.apiBaseUrl}/users/me`).pipe(
      tap(user => {
        const currentToken = this.token();
        if (currentToken) {
          this.user.set(user);
          const stored = this.readSession();
          if (stored) {
            localStorage.setItem(SESSION_KEY, JSON.stringify({ ...stored, user }));
          }
        }
      })
    );
  }

  logout(): void {
    try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    this.user.set(null);
    this.token.set(null);
  }

  private accept(value: AuthResponse): void {
    this.user.set(value.user);
    this.token.set(value.accessToken);
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(value)); } catch { /* ignore */ }
  }

  private readSession(): AuthResponse | null {
    try {
      const value = localStorage.getItem(SESSION_KEY);
      if (!value) return null;
      const parsed = JSON.parse(value) as AuthResponse;
      if (!parsed.accessToken || !parsed.user) return null;
      if (this.isTokenExpired(parsed.accessToken)) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  private isTokenExpired(jwt: string): boolean {
    try {
      const parts = jwt.split('.');
      if (parts.length !== 3) return false;
      const payloadJson = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
      const payload = JSON.parse(payloadJson) as { exp?: number };
      if (typeof payload.exp !== 'number') return false;
      return Date.now() >= payload.exp * 1000;
    } catch {
      return false;
    }
  }
}

export function roleHome(role: Role | undefined | null): string {
  if (role === 'RESTAURANT_ADMIN') return '/admin';
  if (role === 'DELIVERY_PARTNER') return '/delivery';
  return '/';
}
