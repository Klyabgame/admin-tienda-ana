import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { environment } from '../../../environments/environment';
import { HealthApi } from '../../core/api/health.api';
import { formatDateTime } from '../../shared/utils/format';

@Component({
  selector: 'app-system',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto flex max-w-xl flex-col gap-4" aria-labelledby="system-title">
      <h2 id="system-title" class="text-xl font-medium">Estado del sistema</h2>
      @if (health.isLoading()) {
        <mat-progress-bar mode="indeterminate" aria-label="Comprobando estado" />
      }
      @if (health.hasValue()) {
        @let result = health.value();
        <div
          class="border-outline-variant flex items-center gap-4 rounded-xl border p-4"
          role="status"
        >
          <mat-icon
            [class]="result.status === 'UP' ? 'text-primary' : 'text-error'"
            [fontIcon]="result.status === 'UP' ? 'check_circle' : 'cancel'"
          />
          <div>
            <p class="text-lg font-medium">
              API {{ result.status === 'UP' ? 'operativa' : 'sin respuesta' }}
              <span class="text-on-surface-variant text-sm">({{ result.status }})</span>
            </p>
            <p class="text-on-surface-variant text-sm">
              Latencia: {{ result.latencyMs }} ms · Comprobado: {{ checkedAt() }}
            </p>
          </div>
        </div>
      }
      <div class="flex flex-wrap gap-2">
        <button
          mat-stroked-button
          type="button"
          [disabled]="health.isLoading()"
          (click)="health.reload()"
        >
          <mat-icon fontIcon="refresh" />
          Volver a comprobar
        </button>
        @if (swaggerUrl) {
          <a mat-button [href]="swaggerUrl" target="_blank" rel="noopener">
            <mat-icon fontIcon="open_in_new" />
            Abrir Swagger
          </a>
        }
      </div>
    </section>
  `,
})
export default class SystemComponent {
  private readonly api = inject(HealthApi);

  protected readonly health = rxResource({ stream: () => this.api.check() });
  protected readonly swaggerUrl = environment.swaggerUrl;

  protected checkedAt(): string {
    return this.health.hasValue()
      ? formatDateTime(this.health.value().checkedAt.toISOString())
      : '';
  }
}
