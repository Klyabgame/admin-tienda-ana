import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../core/config/api.config';
import { CATEGORY, product, productPage } from '../../core/testing/fixtures';
import DashboardComponent, { summarize } from './dashboard.component';

describe('summarize', () => {
  it('cuenta destacados, sin stock y stock bajo sin solaparse', () => {
    const summary = summarize([
      product({ id: '1', stock: 0, featured: true }),
      product({ id: '2', stock: 3 }),
      product({ id: '3', stock: 4 }),
    ]);
    expect(summary).toMatchObject({ total: 3, featured: 1, outOfStock: 1, lowStockCount: 1 });
    expect(summary.lowStock.map((p) => p.id)).toEqual(['1', '2']);
  });
});

describe('DashboardComponent', () => {
  it('calcula las tarjetas con la API pública', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const backend = TestBed.inject(HttpTestingController);
    const baseUrl = TestBed.inject(API_BASE_URL);
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    backend.expectOne(`${baseUrl}/categories`).flush([CATEGORY]);
    const request = backend.expectOne((req) => req.url === `${baseUrl}/products`);
    expect(request.request.params.get('tamanio')).toBe('50');
    request.flush(
      productPage([product({ stock: 0 }), product({ id: 'p2', stock: 2, featured: true })]),
    );
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Sin stock');
    expect(text).toContain('Stock bajo');
    backend.verify();
  });
});
