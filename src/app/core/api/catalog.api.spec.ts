import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../config/api.config';
import { CatalogApi } from './catalog.api';

describe('CatalogApi', () => {
  it('revalida las lecturas con el servidor para no mostrar datos viejos', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const backend = TestBed.inject(HttpTestingController);
    const baseUrl = TestBed.inject(API_BASE_URL);
    const api = TestBed.inject(CatalogApi);

    api.categories().subscribe();
    api.products().subscribe();
    api.product('polo').subscribe();
    api.related('polo', 4).subscribe();

    for (const request of [
      backend.expectOne(`${baseUrl}/categories`),
      backend.expectOne(`${baseUrl}/products`),
      backend.expectOne(`${baseUrl}/products/polo`),
      backend.expectOne((r) => r.url === `${baseUrl}/products/polo/related`),
    ]) {
      expect(request.request.cache).toBe('no-cache');
    }
    backend.verify();
  });
});
