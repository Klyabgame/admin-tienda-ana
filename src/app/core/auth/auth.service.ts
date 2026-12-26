import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, of, shareReplay, tap, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '../models/auth.model';

const SESSION_KEY = 'ana-admin-session';
export const AUTH_PATHS = ['/auth/login', '/auth/refresh', '/auth/logout'];

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage ?? null;
  private readonly session = signal<AuthResponse | null>(this.restoreSession());
  private refreshInFlight$: Observable<AuthResponse> | null = null;

  readonly user = computed<User | null>(() => this.session()?.user ?? null);
  readonly accessToken = computed(() => this.session()?.accessToken ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);
  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/auth/login`, credentials)
      .pipe(tap((response) => this.storeSession(response)));
  }

  /** Comparte una única petición de refresco: el refresh token es de un solo uso. */
  refresh(): Observable<AuthResponse> {
    const current = this.session();
    if (!current) {
      return throwError(() => new Error('Sin sesión'));
    }
    this.refreshInFlight$ ??= this.http
      .post<AuthResponse>(`${this.baseUrl}/auth/refresh`, { refreshToken: current.refreshToken })
      .pipe(
        tap((response) => this.storeSession(response)),
        finalize(() => (this.refreshInFlight$ = null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    return this.refreshInFlight$;
  }

  logout(): Observable<unknown> {
    const current = this.session();
    this.clearSession();
    void this.router.navigate(['/login']);
    if (!current) {
      return of(null);
    }
    return this.http
      .post<void>(`${this.baseUrl}/auth/logout`, { refreshToken: current.refreshToken })
      .pipe(catchError(() => of(null)));
  }

  expireSession(): void {
    this.clearSession();
    void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
  }

  register(request: RegisterRequest): Observable<User> {
    return this.http.post<User>(`${this.baseUrl}/auth/register`, request);
  }

  private storeSession(response: AuthResponse): void {
    this.session.set(response);
    this.storage?.setItem(SESSION_KEY, JSON.stringify(response));
  }

  private clearSession(): void {
    this.session.set(null);
    this.storage?.removeItem(SESSION_KEY);
  }

  private restoreSession(): AuthResponse | null {
    const raw = this.storage?.getItem(SESSION_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as AuthResponse;
    } catch {
      return null;
    }
  }
}
