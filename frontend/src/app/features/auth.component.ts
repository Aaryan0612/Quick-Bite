import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService, roleHome } from '../core/auth.service';
import { FoodImageService } from '../core/food-image.service';
import { FoodPhotoComponent } from '../shared/food-photo.component';
import { extractApiError } from '../models';

@Component({
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, FoodPhotoComponent],
  template: `
    <section class="auth-page">
      <div class="auth-showcase">
        <div class="auth-showcase-copy">
          <h1>{{ register ? 'Fresh plates, zero friction.' : 'Your table is ready.' }}</h1>
          <p>
            {{
              register
                ? 'Create a Customer account to build your bag, lock server-verified totals and follow your order from pass to doorstep.'
                : 'Sign in with your QuickBite account to pick up right where you left off.'
            }}
          </p>
          <p class="auth-role-note" *ngIf="register">
            Public registration creates Customer accounts only. Restaurant Admin and Delivery Partner accounts are pre-provisioned.
          </p>
        </div>

        <div class="auth-showcase-photo">
          <qb-food-photo
            [srcOverride]="foodImages.storyFriendsImage.src"
            [altOverride]="foodImages.storyFriendsImage.alt"
            ratio="4/3"
            [priority]="true"
          />
        </div>
      </div>

      <div class="auth-card">
        <h2>{{ register ? 'Create your account' : 'Sign in' }}</h2>
        <p class="muted-text">
          {{ register ? 'Enter your contact details and a 12+ character password.' : 'Use your registered QuickBite email and password.' }}
        </p>

        <p *ngIf="sessionExpired" class="alert info" role="status">
          Your previous session expired. Sign in again to continue.
        </p>

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="field-group" *ngIf="register">
            <label for="fullName">Full name</label>
            <input
              id="fullName"
              formControlName="fullName"
              autocomplete="name"
              placeholder="Asha Patil"
              [class.input-invalid]="showError('fullName')"
            />
            <span *ngIf="showError('fullName')" class="field-error">{{ fieldErrorMessage('fullName') }}</span>
          </div>

          <div class="field-group">
            <label for="email">Email address</label>
            <input
              id="email"
              formControlName="email"
              type="email"
              autocomplete="email"
              placeholder="you@example.com"
              [class.input-invalid]="showError('email')"
            />
            <span *ngIf="showError('email')" class="field-error">{{ fieldErrorMessage('email') }}</span>
          </div>

          <div class="field-group" *ngIf="register">
            <label for="phone">Phone number</label>
            <input
              id="phone"
              formControlName="phone"
              type="tel"
              autocomplete="tel"
              placeholder="9876543210"
              [class.input-invalid]="showError('phone')"
            />
            <span *ngIf="showError('phone')" class="field-error">{{ fieldErrorMessage('phone') }}</span>
          </div>

          <div class="field-group">
            <label for="password">Password</label>
            <input
              id="password"
              formControlName="password"
              type="password"
              [autocomplete]="register ? 'new-password' : 'current-password'"
              [placeholder]="register ? 'At least 12 characters' : 'Enter your password'"
              [class.input-invalid]="showError('password')"
            />
            <span *ngIf="showError('password')" class="field-error">{{ fieldErrorMessage('password') }}</span>
          </div>

          <p *ngIf="error" class="alert error" role="alert">{{ error }}</p>

          <button type="submit" class="button button-tomato full-button" [disabled]="loading">
            {{ loading ? 'One moment…' : register ? 'Create account' : 'Sign in' }}
          </button>
        </form>

        <p class="auth-switch">
          {{ register ? 'Already have an account?' : 'New to QuickBite?' }}
          <a [routerLink]="register ? '/login' : '/register'" [queryParams]="returnUrlQuery">
            {{ register ? 'Sign in' : 'Create customer account' }}
          </a>
        </p>
      </div>
    </section>
  `
})
export class AuthComponent {
  readonly register: boolean;
  readonly sessionExpired: boolean;
  readonly returnUrlQuery: Record<string, string>;
  readonly form;

  loading = false;
  submitted = false;
  error = '';
  serverFieldErrors: Record<string, string> = {};

  constructor(
    fb: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly auth: AuthService,
    readonly foodImages: FoodImageService
  ) {
    this.register = this.route.snapshot.data['mode'] === 'register';
    this.sessionExpired = this.route.snapshot.queryParamMap.get('expired') === '1';
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    this.returnUrlQuery = returnUrl ? { returnUrl } : {};

    this.form = fb.group({
      fullName: [''],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(180)]],
      phone: [''],
      password: [
        '',
        this.register
          ? [Validators.required, Validators.minLength(12), Validators.maxLength(100)]
          : [Validators.required]
      ]
    });

    if (this.register) {
      this.form.controls['fullName'].addValidators([Validators.required, Validators.maxLength(120)]);
      this.form.controls['phone'].addValidators([Validators.required, Validators.maxLength(25)]);
    }
  }

  showError(field: 'fullName' | 'email' | 'phone' | 'password'): boolean {
    if (this.serverFieldErrors[field]) return true;
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.submitted);
  }

  fieldErrorMessage(field: 'fullName' | 'email' | 'phone' | 'password'): string {
    if (this.serverFieldErrors[field]) return this.serverFieldErrors[field];
    const control = this.form.controls[field];
    if (control.hasError('required')) return 'This field is required.';
    if (control.hasError('email')) return 'Enter a valid email address.';
    if (control.hasError('minlength')) return 'Password must be at least 12 characters.';
    if (control.hasError('maxlength')) return 'Value exceeds maximum length.';
    return 'Please enter a valid value.';
  }

  submit(): void {
    this.submitted = true;
    this.error = '';
    this.serverFieldErrors = {};
    if (this.form.invalid) return;

    this.loading = true;
    const value = this.form.getRawValue();
    const request = this.register
      ? this.auth.register(
          (value.fullName ?? '').trim(),
          (value.email ?? '').trim(),
          (value.phone ?? '').trim(),
          value.password ?? ''
        )
      : this.auth.login((value.email ?? '').trim(), value.password ?? '');

    request.subscribe({
      next: result => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const target =
          returnUrl && result.user.role === 'CUSTOMER'
            ? returnUrl
            : roleHome(result.user.role);
        this.router.navigateByUrl(target);
      },
      error: err => {
        const parsed = extractApiError(
          err,
          'We could not sign you in. Check your details and try again.'
        );
        this.error = parsed.message;
        this.serverFieldErrors = parsed.fieldErrors;
        this.loading = false;
      }
    });
  }
}
