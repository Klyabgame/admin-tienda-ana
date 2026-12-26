import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../core/config/api.config';
import { CATEGORY, product, productPage } from '../../core/testing/fixtures';
import ProductListComponent from './product-list.component';

describe('ProductListComponent', () => {
  let fixture: ComponentFixture<ProductListComponent>;
  let backend: HttpTestingController;
  let baseUrl: string;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    backend = TestBed.inject(HttpTestingController);
    baseUrl = TestBed.inject(API_BASE_URL);
    fixture = TestBed.createComponent(ProductListComponent);
    fixture.detectChanges();
    backend.expectOne(`${baseUrl}/categories`).flush([CATEGORY]);
  });

  afterEach(() => backend.verify());

  const element = () => fixture.nativeElement as HTMLElement;

  it('pide la primera página y muestra precio en soles y stock bajo', async () => {
    const request = backend.expectOne((req) => req.url === `${baseUrl}/products`);
    expect(request.request.params.get('pagina')).toBe('1');
    expect(request.request.params.get('tamanio')).toBe('10');
    request.flush(productPage([product({ stock: 2, featured: true })]));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(element().querySelectorAll('tr[mat-row]')).toHaveLength(1);
    expect(element().textContent).toContain('Colonia fresca');
    expect(element().textContent).toMatch(/S\/\s?89[.,]90/);
    expect(element().textContent).toContain('Stock bajo');
  });

  it('muestra el estado vacío', async () => {
    backend.expectOne((req) => req.url === `${baseUrl}/products`).flush(productPage([]));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element().textContent).toContain('No hay productos');
  });

  it('muestra el error con opción de reintentar', async () => {
    backend
      .expectOne((req) => req.url === `${baseUrl}/products`)
      .flush({}, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element().querySelector('[role="alert"]')?.textContent).toContain(
      'No se pudieron cargar',
    );
    expect(element().textContent).toContain('Reintentar');
  });
});
