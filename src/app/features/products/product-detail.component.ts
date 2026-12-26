import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CatalogApi } from '../../core/api/catalog.api';
import { toApiError } from '../../core/http/api-error';
import { Product, VARIANT_KIND_LABELS, Variant } from '../../core/models/catalog.model';
import { StateMessageComponent } from '../../shared/components/state-message.component';
import { StockChipComponent } from '../../shared/components/stock-chip.component';
import { LocaleDateTimePipe, PenCurrencyPipe } from '../../shared/pipes/format.pipes';
import { resolveImageUrl } from '../../shared/utils/image-url';

const RELATED_LIMIT = 4;
const NOT_FOUND = 404;

@Component({
  selector: 'app-product-detail',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    LocaleDateTimePipe,
    PenCurrencyPipe,
    StateMessageComponent,
    StockChipComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-detail.component.html',
})
export default class ProductDetailComponent {
  private readonly api = inject(CatalogApi);

  readonly slug = input.required<string>();

  protected readonly data = rxResource({
    params: () => this.slug(),
    stream: ({ params }) =>
      forkJoin({
        product: this.api.product(params),
        related: this.api.related(params, RELATED_LIMIT),
      }),
  });
  protected readonly notFound = computed(() => {
    const error = this.data.error();
    return error instanceof HttpErrorResponse && error.status === NOT_FOUND;
  });
  protected readonly errorMessage = computed(() => toApiError(this.data.error()).message);

  protected readonly selectedImage = signal(0);
  protected readonly variantColumns = ['label', 'kind', 'stock', 'finalPrice'];

  constructor() {
    effect(() => {
      this.slug();
      untracked(() => this.selectedImage.set(0));
    });
  }

  protected imageUrl(path: string): string {
    return resolveImageUrl(path);
  }

  protected kindLabel(variant: Variant): string {
    return VARIANT_KIND_LABELS[variant.kind];
  }

  protected finalPrice(product: Product, variant: Variant): number {
    return product.price + (variant.priceDelta ?? 0);
  }
}
