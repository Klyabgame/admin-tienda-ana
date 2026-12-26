import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../config/api.config';
import { ADMIN_USER, authResponse } from '../testing/fixtures';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let backend: HttpTestingController;
  let baseUrl: string;

  function setup(): AuthService {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', children: [] }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    baseUrl = TestBed.inject(API_BASE_URL);
    return TestBed.inject(AuthService);
  }

  beforeEach(() => localStorage.clear());

  it('guarda la sesión al iniciar sesión y expone el rol', () => {
    const auth = setup();
    auth.login({ email: ADMIN_USER.email, password: 'secreto' }).subscribe();
    backend.expectOne(`${baseUrl}/auth/login`).flush(authResponse());
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.isAdmin()).toBe(true);
    expect(localStorage.getItem('ana-admin-session')).toContain('access-1');
  });

  it('isAdmin es falso para un editor', () => {
    const auth = setup();
    auth.login({ email: 'e@b.pe', password: 'x' }).subscribe();
    backend
      .expectOne(`${baseUrl}/auth/login`)
      .flush(authResponse('1', { ...ADMIN_USER, role: 'EDITOR' }));
    expect(auth.isAdmin()).toBe(false);
  });

  it('restaura la sesión guardada', () => {
    localStorage.setItem('ana-admin-session', JSON.stringify(authResponse('9')));
    expect(setup().accessToken()).toBe('access-9');
  });

  it('al cerrar sesión limpia el estado y avisa al servidor', () => {
    localStorage.setItem('ana-admin-session', JSON.stringify(authResponse('3')));
    const auth = setup();
    auth.logout().subscribe();
    const request = backend.expectOne(`${baseUrl}/auth/logout`);
    expect(request.request.body).toEqual({ refreshToken: 'refresh-3' });
    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('ana-admin-session')).toBeNull();
  });
});
