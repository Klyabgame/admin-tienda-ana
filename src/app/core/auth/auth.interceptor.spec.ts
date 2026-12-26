import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../config/api.config';
import { authResponse } from '../testing/fixtures';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;
  let baseUrl: string;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', children: [] }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    baseUrl = TestBed.inject(API_BASE_URL);
    auth.login({ email: 'a@b.pe', password: 'x' }).subscribe();
    backend.expectOne(`${baseUrl}/auth/login`).flush(authResponse('1'));
  });

  afterEach(() => backend.verify());

  it('añade el token Bearer a las peticiones de la API', () => {
    http.get(`${baseUrl}/categories`).subscribe();
    const request = backend.expectOne(`${baseUrl}/categories`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-1');
    request.flush([]);
  });

  it('renueva la sesión una sola vez ante varios 401 simultáneos y reintenta', () => {
    const results: unknown[] = [];
    http.get(`${baseUrl}/a`).subscribe((value) => results.push(value));
    http.get(`${baseUrl}/b`).subscribe((value) => results.push(value));
    backend.expectOne(`${baseUrl}/a`).flush({}, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${baseUrl}/b`).flush({}, { status: 401, statusText: 'Unauthorized' });

    const refresh = backend.expectOne(`${baseUrl}/auth/refresh`);
    expect(refresh.request.body).toEqual({ refreshToken: 'refresh-1' });
    refresh.flush(authResponse('2'));

    const retryA = backend.expectOne(`${baseUrl}/a`);
    const retryB = backend.expectOne(`${baseUrl}/b`);
    expect(retryA.request.headers.get('Authorization')).toBe('Bearer access-2');
    retryA.flush('a');
    retryB.flush('b');
    expect(results).toEqual(['a', 'b']);
  });

  it('cierra la sesión si el refresco falla', () => {
    http.get(`${baseUrl}/a`).subscribe({ error: () => undefined });
    backend.expectOne(`${baseUrl}/a`).flush({}, { status: 401, statusText: 'Unauthorized' });
    backend
      .expectOne(`${baseUrl}/auth/refresh`)
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isAuthenticated()).toBe(false);
  });
});
