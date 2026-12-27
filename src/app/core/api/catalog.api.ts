import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { MAX_API_PAGE_SIZE } from '../config/app.constants';
import { Category, Product, ProductPage, ProductQuery } from '../models/catalog.model';

const REVALIDATE = { cache: 'no-cache' } as const;

@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  categories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.baseUrl}/categories`, REVALIDATE);
  }

  products(query: ProductQuery = {}): Observable<ProductPage> {
    let params = new HttpParams();
    const search = query.search?.trim();
    if (search) params = params.set('search', search);
    if (query.categorySlug) params = params.set('categoria', query.categorySlug);
    if (query.sort) params = params.set('orden', query.sort);
    if (query.page) params = params.set('pagina', query.page);
    if (query.pageSize) params = params.set('tamanio', query.pageSize);
    return this.http.get<ProductPage>(`${this.baseUrl}/products`, { params, ...REVALIDATE });
  }

  product(slug: string): Observable<Product> {
    return this.http.get<Product>(
      `${this.baseUrl}/products/${encodeURIComponent(slug)}`,
      REVALIDATE,
    );
  }

  related(slug: string, limit: number): Observable<Product[]> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<Product[]>(
      `${this.baseUrl}/products/${encodeURIComponent(slug)}/related`,
      { params, ...REVALIDATE },
    );
  }

  /** Recorre todas las páginas del catálogo con el tamaño máximo permitido. */
  allProducts(): Observable<Product[]> {
    const page = (number: number) => this.products({ page: number, pageSize: MAX_API_PAGE_SIZE });
    return page(1).pipe(
      switchMap((first) => {
        if (first.totalPages <= 1) {
          return of(first.items);
        }
        const remaining = Array.from({ length: first.totalPages - 1 }, (_, index) => index + 2);
        return forkJoin(remaining.map((number) => page(number).pipe(map((p) => p.items)))).pipe(
          map((pages) => [first.items, ...pages].flat()),
        );
      }),
    );
  }
}
