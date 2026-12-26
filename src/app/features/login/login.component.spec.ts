import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../core/config/api.config';
import { authResponse } from '../../core/testing/fixtures';
import LoginComponent from './login.component';

describe('LoginComponent', () => {
  function setup() {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    return {
      fixture,
      element: fixture.nativeElement as HTMLElement,
      backend: TestBed.inject(HttpTestingController),
      url: `${TestBed.inject(API_BASE_URL)}/auth/login`,
    };
  }

  function fill(element: HTMLElement, email: string, password: string) {
    const [emailInput, passwordInput] = Array.from(element.querySelectorAll('input'));
    emailInput.value = email;
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = password;
    passwordInput.dispatchEvent(new Event('input'));
  }

  it('no envía el formulario si está vacío', () => {
    const { fixture, element, backend } = setup();
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    backend.expectNone(() => true);
    expect(element.textContent).toContain('Ingresa tu correo.');
  });

  it('muestra un mensaje genérico ante un 401', async () => {
    const { fixture, element, backend, url } = setup();
    fill(element, 'ana@boutiqueana.com.pe', 'incorrecta');
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    backend.expectOne(url).flush({}, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Credenciales inválidas',
    );
  });

  it('navega al dashboard tras iniciar sesión', () => {
    const { element, backend, url } = setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fill(element, 'ana@boutiqueana.com.pe', 'secreto-largo');
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    backend.expectOne(url).flush(authResponse());
    expect(navigate).toHaveBeenCalledWith('/dashboard');
  });
});
