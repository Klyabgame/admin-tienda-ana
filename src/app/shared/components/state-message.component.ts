import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-state-message',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="text-on-surface-variant flex flex-col items-center gap-2 px-4 py-12 text-center"
      [attr.role]="tone() === 'error' ? 'alert' : 'status'"
    >
      <mat-icon class="text-4xl" [class.text-error]="tone() === 'error'" [fontIcon]="icon()" />
      <p class="text-on-surface text-lg font-medium">{{ title() }}</p>
      @if (message()) {
        <p>{{ message() }}</p>
      }
      <ng-content />
    </div>
  `,
})
export class StateMessageComponent {
  readonly icon = input.required<string>();
  readonly title = input.required<string>();
  readonly message = input<string>();
  readonly tone = input<'neutral' | 'error'>('neutral');
}
