import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LOW_STOCK_THRESHOLD } from '../../core/config/app.constants';

@Component({
  selector: 'app-stock-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span
    class="inline-flex min-w-10 items-center justify-center rounded-full px-2.5 py-0.5 text-sm font-medium"
    [class]="tone()"
    >{{ stock() }}<span class="sr-only"> unidades. {{ description() }}</span></span
  >`,
})
export class StockChipComponent {
  readonly stock = input.required<number>();

  protected readonly tone = computed(() => {
    if (this.stock() === 0) return 'bg-error-container text-on-error-container';
    if (this.stock() <= LOW_STOCK_THRESHOLD)
      return 'bg-warning-container text-on-warning-container';
    return 'bg-surface-high text-on-surface';
  });
  protected readonly description = computed(() => {
    if (this.stock() === 0) return 'Sin stock';
    if (this.stock() <= LOW_STOCK_THRESHOLD) return 'Stock bajo';
    return '';
  });
}
