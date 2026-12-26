import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { startWith } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { toApiError } from '../../core/http/api-error';
import { ROLE_LABELS, Role, User } from '../../core/models/auth.model';
import { evaluatePassword, PASSWORD_MAX, PASSWORD_MIN } from '../../shared/utils/password-strength';

const MAX_EMAIL = 254;
const MAX_NAME = 100;
const FORBIDDEN = 403;
const CONFLICT = 409;
const PERCENT = 100;
const ROLES = Object.keys(ROLE_LABELS) as Role[];

@Component({
  selector: 'app-users',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './users.component.html',
})
export default class UsersComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);

  protected readonly limits = { email: MAX_EMAIL, name: MAX_NAME, password: PASSWORD_MAX };
  protected readonly roles = ROLES.map((value) => ({ value, label: ROLE_LABELS[value] }));
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(MAX_EMAIL)]],
    fullName: ['', [Validators.required, Validators.maxLength(MAX_NAME)]],
    password: [
      '',
      [Validators.required, Validators.minLength(PASSWORD_MIN), Validators.maxLength(PASSWORD_MAX)],
    ],
    role: this.fb.control<Role>('EDITOR'),
  });

  protected readonly passwordVisible = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly created = signal<User | null>(null);

  private readonly password = toSignal(
    this.form.controls.password.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );
  protected readonly strength = computed(() => evaluatePassword(this.password()));
  protected readonly strengthPercent = computed(
    () => (this.strength().score / this.strength().total) * PERCENT,
  );

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    const value = this.form.getRawValue();
    this.auth
      .register({ ...value, email: value.email.trim(), fullName: value.fullName.trim() })
      .subscribe({
        next: (user) => {
          this.saving.set(false);
          this.created.set(user);
          this.form.reset({ role: 'EDITOR' });
          this.passwordVisible.set(false);
        },
        error: (error: unknown) => {
          this.saving.set(false);
          const apiError = toApiError(error);
          if (apiError.status === CONFLICT) {
            this.form.controls.email.setErrors({ server: 'Ya existe un usuario con ese correo.' });
          } else if (apiError.status === FORBIDDEN) {
            this.formError.set('Solo un administrador puede registrar usuarios.');
          } else {
            this.formError.set(apiError.message);
          }
        },
      });
  }
}
