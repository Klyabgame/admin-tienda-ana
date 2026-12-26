import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CatalogApi } from '../../core/api/catalog.api';
import { LOW_STOCK_THRESHOLD } from '../../core/config/app.constants';
import { toApiError } from '../../core/http/api-error';
import { Product } from '../../core/models/catalog.model';
import { StateMessageComponent } from '../../shared/components/state-message.component';
import { StockChipComponent } from '../../shared/components/stock-chip.component';
import { LocaleDateTimePipe } from '../../shared/pipes/format.pipes';

const LIST_SIZE = 5;

export function summarize(products: Product[]) {
  const byRecent = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const lowStock = products
    .filter((product) => product.stock <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.stock - b.stock);
  return {
    total: products.length,
    featured: products.filter((product) => product.featured).length,
    outOfStock: products.filter((product) => product.stock === 0).length,
    lowStockCount: products.filter(
      (product) => product.stock > 0 && product.stock <= LOW_STOCK_THRESHOLD,
    ).length,
    recent: byRecent.slice(0, LIST_SIZE),
    lowStock: lowStock.slice(0, LIST_SIZE),
  };
}

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    StateMessageComponent,
    StockChipComponent,
    LocaleDateTimePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (data.isLoading()) {
      <mat-progress-bar mode="indeterminate" aria-label="Cargando dashboard" />
    }
    @if (data.error(); as error) {
      <app-state-message
        icon="error"
        tone="error"
        title="No se pudo cargar el dashboard"
        [message]="errorMessage()"
      >
        <button mat-stroked-button type="button" (click)="data.reload()">Reintentar</button>
      </app-state-message>
    } @else if (summary(); as s) {
      <section aria-label="Resumen" class="grid grid-cols-2 gap-4 lg:grid-cols-5">
        @for (card of cards(); track card.label) {
          <div class="bg-surface-low border-outline-variant rounded-xl border p-4">
            <div class="text-on-surface-variant flex items-center gap-2 text-sm">
              <mat-icon [fontIcon]="card.icon" />
              {{ card.label }}
            </div>
            <div class="mt-2 text-3xl font-medium">{{ card.value }}</div>
          </div>
        }
      </section>

      <div class="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="recent-title">
          <h2 id="recent-title" class="mb-2 text-lg font-medium">Últimos creados</h2>
          <ul class="border-outline-variant divide-outline-variant divide-y rounded-xl border">
            @for (product of s.recent; track product.id) {
              <li class="flex items-center justify-between gap-3 p-3">
                <a
                  class="text-primary truncate font-medium"
                  [routerLink]="['/productos', product.slug]"
                >
                  {{ product.name }}
                </a>
                <span class="text-on-surface-variant shrink-0 text-sm">
                  {{ product.createdAt | localeDateTime }}
                </span>
              </li>
            } @empty {
              <li class="text-on-surface-variant p-3">Aún no hay productos.</li>
            }
          </ul>
        </section>

        <section aria-labelledby="low-title">
          <h2 id="low-title" class="mb-2 text-lg font-medium">Stock bajo o agotado</h2>
          <ul class="border-outline-variant divide-outline-variant divide-y rounded-xl border">
            @for (product of s.lowStock; track product.id) {
              <li class="flex items-center justify-between gap-3 p-3">
                <a
                  class="text-primary truncate font-medium"
                  [routerLink]="['/productos', product.slug]"
                >
                  {{ product.name }}
                </a>
                <app-stock-chip [stock]="product.stock" />
              </li>
            } @empty {
              <li class="text-on-surface-variant p-3">
                Todo el inventario tiene stock suficiente.
              </li>
            }
          </ul>
        </section>
      </div>
    }
  `,
})
export default class DashboardComponent {
  private readonly api = inject(CatalogApi);

  protected readonly data = rxResource({
    stream: () => forkJoin({ products: this.api.allProducts(), categories: this.api.categories() }),
  });

  protected readonly errorMessage = computed(() => toApiError(this.data.error()).message);
  protected readonly summary = computed(() => {
    const value = this.data.value();
    return value ? summarize(value.products) : null;
  });
  protected readonly cards = computed(() => {
    const value = this.data.value();
    const s = this.summary();
    if (!value || !s) return [];
    return [
      { label: 'Productos', icon: 'inventory_2', value: s.total },
      { label: 'Categorías', icon: 'category', value: value.categories.length },
      { label: 'Destacados', icon: 'star', value: s.featured },
      { label: 'Sin stock', icon: 'production_quantity_limits', value: s.outOfStock },
      { label: `Stock bajo (≤${LOW_STOCK_THRESHOLD})`, icon: 'warning', value: s.lowStockCount },
    ];
  });
}
