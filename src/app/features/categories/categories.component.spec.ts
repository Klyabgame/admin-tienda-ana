import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../core/config/api.config';
import { CATEGORY, product, productPage } from '../../core/testing/fixtures';
import CategoriesComponent from './categories.component';

describe('CategoriesComponent', () => {
  it('muestra el conteo de productos por categoría', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const backend = TestBed.inject(HttpTestingController);
    const baseUrl = TestBed.inject(API_BASE_URL);
    const fixture = TestBed.createComponent(CategoriesComponent);
    fixture.detectChanges();

    backend
      .expectOne(`${baseUrl}/categories`)
      .flush([CATEGORY, { id: 'c2', slug: 'cremas', name: 'Cremas' }]);
    backend
      .expectOne((req) => req.url === `${baseUrl}/products`)
      .flush(productPage([product(), product({ id: 'p2' })]));
    await fixture.whenStable();
    fixture.detectChanges();

    const rows = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('tr[mat-row]'),
    ).map((row) =>
      Array.from(row.querySelectorAll('td'))
        .slice(0, 3)
        .map((cell) => cell.textContent?.trim()),
    );
    expect(rows).toEqual([
      ['Colonias', 'colonias', '2'],
      ['Cremas', 'cremas', '0'],
    ]);
    backend.verify();
  });
});
