import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, filter, switchMap } from 'rxjs';
import { AdminApi } from '../../core/api/admin.api';
import { CatalogApi } from '../../core/api/catalog.api';
import {
  DEFAULT_PAGE_SIZE,
  MAX_API_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  SEARCH_DEBOUNCE_MS,
} from '../../core/config/app.constants';
import { toApiError } from '../../core/http/api-error';
import { PRODUCT_SORT_LABELS, Product, ProductSort } from '../../core/models/catalog.model';
import { ConfirmService } from '../../core/ui/confirm.service';
import { Notifier } from '../../core/ui/notifier.service';
import { StateMessageComponent } from '../../shared/components/state-message.component';
import { StockChipComponent } from '../../shared/components/stock-chip.component';
import { PenCurrencyPipe } from '../../shared/pipes/format.pipes';
import { resolveImageUrl } from '../../shared/utils/image-url';

const DEFAULT_SORT: ProductSort = 'relevance';
const SORT_OPTIONS = Object.keys(PRODUCT_SORT_LABELS) as ProductSort[];

function toPositiveInt(value: string | undefined, fallback: number, max = Infinity): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed >= 1 ? Math.min(parsed, max) : fallback;
}

@Component({
  selector: 'app-product-list',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
    PenCurrencyPipe,
    StateMessageComponent,
    StockChipComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-list.component.html',
})
export default class ProductListComponent implements OnInit {
  private readonly catalog = inject(CatalogApi);
  private readonly admin = inject(AdminApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly confirm = inject(ConfirmService);
  private readonly notifier = inject(Notifier);
  private readonly destroyRef = inject(DestroyRef);

  readonly q = input<string>();
  readonly categoria = input<string>();
  readonly orden = input<string>();
  readonly pagina = input<string>();
  readonly tamanio = input<string>();

  protected readonly columns = [
    'image',
    'name',
    'category',
    'price',
    'stock',
    'featured',
    'actions',
  ];
  protected readonly pageSizeOptions = PAGE_SIZE_OPTIONS;
  protected readonly sortOptions = SORT_OPTIONS.map((value) => ({
    value,
    label: PRODUCT_SORT_LABELS[value],
  }));
  protected readonly searchControl = new FormControl('', { nonNullable: true });

  protected readonly page = computed(() => toPositiveInt(this.pagina(), 1));
  protected readonly pageSize = computed(() =>
    toPositiveInt(this.tamanio(), DEFAULT_PAGE_SIZE, MAX_API_PAGE_SIZE),
  );
  protected readonly sort = computed<ProductSort>(() => {
    const value = this.orden() as ProductSort;
    return SORT_OPTIONS.includes(value) ? value : DEFAULT_SORT;
  });

  protected readonly categories = rxResource({ stream: () => this.catalog.categories() });
  protected readonly products = rxResource({
    params: () => ({
      search: this.q(),
      categorySlug: this.categoria(),
      sort: this.sort(),
      page: this.page(),
      pageSize: this.pageSize(),
    }),
    stream: ({ params }) => this.catalog.products(params),
  });
  protected readonly errorMessage = computed(() => toApiError(this.products.error()).message);
  protected readonly hasFilters = computed(() => Boolean(this.q() || this.categoria()));

  ngOnInit(): void {
    this.searchControl.setValue(this.q() ?? '', { emitEvent: false });
    this.searchControl.valueChanges
      .pipe(
        debounceTime(SEARCH_DEBOUNCE_MS),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((value) => this.updateQuery({ q: value.trim() || null, pagina: null }));
  }

  protected setCategory(slug: string | null): void {
    this.updateQuery({ categoria: slug, pagina: null });
  }

  protected setSort(sort: ProductSort): void {
    this.updateQuery({ orden: sort === DEFAULT_SORT ? null : sort, pagina: null });
  }

  protected onPage(event: PageEvent): void {
    this.updateQuery({
      pagina: event.pageIndex === 0 ? null : event.pageIndex + 1,
      tamanio: event.pageSize === DEFAULT_PAGE_SIZE ? null : event.pageSize,
    });
  }

  protected clearFilters(): void {
    this.searchControl.setValue('', { emitEvent: false });
    this.updateQuery({ q: null, categoria: null, pagina: null });
  }

  protected thumbnail(product: Product): string | null {
    return product.images.length ? resolveImageUrl(product.images[0]) : null;
  }

  protected remove(product: Product): void {
    this.confirm
      .confirm({
        title: 'Eliminar producto',
        message: `¿Eliminar "${product.name}"? Esta acción no se puede deshacer.`,
        confirmLabel: 'Eliminar',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.admin.deleteProduct(product.id)),
      )
      .subscribe({
        next: () => {
          this.notifier.show('Producto eliminado.');
          this.products.reload();
        },
        error: (error: unknown) => this.notifier.show(toApiError(error).message),
      });
  }

  private updateQuery(queryParams: Params): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}
