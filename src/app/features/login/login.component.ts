import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { toApiError } from '../../core/http/api-error';

const INVALID_CREDENTIALS = 'Credenciales inválidas.';
const UNAUTHORIZED = 401;

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="bg-surface-low flex min-h-dvh items-center justify-center p-4">
      <section
        class="bg-surface-lowest border-outline-variant w-full max-w-md rounded-2xl border p-6 shadow-sm sm:p-8"
        aria-labelledby="login-title"
      >
        <h1 id="login-title" class="text-primary mb-1 text-2xl font-medium">Tienda Ana</h1>
        <p class="text-on-surface-variant mb-6">Inicia sesión para administrar la tienda.</p>

        <form class="flex flex-col gap-2" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <mat-form-field>
            <mat-label>Correo electrónico</mat-label>
            <input
              #emailInput
              matInput
              type="email"
              formControlName="email"
              autocomplete="username"
              inputmode="email"
            />
            @if (form.controls.email.hasError('required')) {
              <mat-error>Ingresa tu correo.</mat-error>
            } @else if (form.controls.email.hasError('email')) {
              <mat-error>Ingresa un correo válido.</mat-error>
            }
          </mat-form-field>

          <mat-form-field>
            <mat-label>Contraseña</mat-label>
            <input
              matInput
              formControlName="password"
              autocomplete="current-password"
              [type]="passwordVisible() ? 'text' : 'password'"
            />
            <button
              mat-icon-button
              matSuffix
              type="button"
              [attr.aria-label]="passwordVisible() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
              [attr.aria-pressed]="passwordVisible()"
              (click)="passwordVisible.set(!passwordVisible())"
            >
              <mat-icon [fontIcon]="passwordVisible() ? 'visibility_off' : 'visibility'" />
            </button>
            @if (form.controls.password.hasError('required')) {
              <mat-error>Ingresa tu contraseña.</mat-error>
            }
          </mat-form-field>

          @if (errorMessage(); as message) {
            <p
              class="bg-error-container text-on-error-container rounded-lg px-4 py-3 text-sm"
              role="alert"
            >
              {{ message }}
            </p>
          }

          <button mat-flat-button type="submit" class="mt-2" [disabled]="loading()">
            @if (loading()) {
              <mat-spinner diameter="20" aria-label="Iniciando sesión" />
            } @else {
              Iniciar sesión
            }
          </button>
        </form>
      </section>
    </main>
  `,
})
export default class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly emailInput = viewChild.required<ElementRef<HTMLInputElement>>('emailInput');

  readonly returnUrl = input<string | undefined>();

  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  protected readonly passwordVisible = signal(false);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  constructor() {
    afterNextRender(() => this.emailInput().nativeElement.focus());
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.errorMessage.set(null);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigateByUrl(this.safeReturnUrl()),
      error: (error: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(
          error instanceof HttpErrorResponse && error.status === UNAUTHORIZED
            ? INVALID_CREDENTIALS
            : toApiError(error).message,
        );
      },
    });
  }

  private safeReturnUrl(): string {
    const target = this.returnUrl();
    return target?.startsWith('/') && !target.startsWith('//') ? target : '/dashboard';
  }
}
