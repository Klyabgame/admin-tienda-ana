import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../core/config/api.config';
import { ADMIN_USER } from '../../core/testing/fixtures';
import UsersComponent from './users.component';

describe('UsersComponent', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(UsersComponent);
    fixture.detectChanges();
    const form = fixture.componentInstance['form'];
    form.patchValue({
      email: 'nuevo@boutiqueana.com.pe',
      fullName: 'Nuevo Editor',
      password: 'Contraseña-segura-1',
    });
    return {
      fixture,
      form,
      backend: TestBed.inject(HttpTestingController),
      url: `${TestBed.inject(API_BASE_URL)}/auth/register`,
    };
  }

  it('no envía una contraseña de menos de 10 caracteres', () => {
    const { fixture, form, backend } = setup();
    form.patchValue({ password: 'corta' });
    fixture.componentInstance['submit']();
    backend.expectNone(() => true);
    expect(form.controls.password.invalid).toBe(true);
  });

  it('registra el usuario y muestra la confirmación', () => {
    const { fixture, backend, url } = setup();
    fixture.componentInstance['submit']();
    const request = backend.expectOne(url);
    expect(request.request.body).toMatchObject({
      role: 'EDITOR',
      email: 'nuevo@boutiqueana.com.pe',
    });
    request.flush({ ...ADMIN_USER, role: 'EDITOR', fullName: 'Nuevo Editor' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Usuario creado');
  });

  it('muestra el 409 en el campo correo', () => {
    const { fixture, form, backend, url } = setup();
    fixture.componentInstance['submit']();
    backend.expectOne(url).flush({ detail: 'x' }, { status: 409, statusText: 'Conflict' });
    expect(form.controls.email.getError('server')).toContain('Ya existe');
  });

  it('explica el 403 de un editor', () => {
    const { fixture, backend, url } = setup();
    fixture.componentInstance['submit']();
    backend.expectOne(url).flush({}, { status: 403, statusText: 'Forbidden' });
    expect(fixture.componentInstance['formError']()).toContain('administrador');
  });
});
