import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AdminApi } from '../../core/api/admin.api';
import { toApiError } from '../../core/http/api-error';
import { Category } from '../../core/models/catalog.model';
import { SLUG_PATTERN, slugify } from '../../shared/utils/slug';

const MAX_NAME = 80;
const MAX_SLUG = 120;
const CONFLICT = 409;

@Component({
  selector: 'app-category-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ category ? 'Editar categoría' : 'Nueva categoría' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <mat-dialog-content class="flex flex-col pt-2">
        <mat-form-field>
          <mat-label>Nombre</mat-label>
          <input matInput formControlName="name" [attr.maxlength]="maxName" />
          @if (form.controls.name.hasError('required')) {
            <mat-error>El nombre es obligatorio.</mat-error>
          }
        </mat-form-field>
        <mat-form-field>
          <mat-label>Slug</mat-label>
          <input
            matInput
            formControlName="slug"
            [attr.maxlength]="maxSlug"
            (input)="slugEdited = true"
          />
          @if (form.controls.slug.hasError('server')) {
            <mat-error>{{ form.controls.slug.getError('server') }}</mat-error>
          } @else if (form.controls.slug.hasError('required')) {
            <mat-error>El slug es obligatorio.</mat-error>
          } @else if (form.controls.slug.hasError('pattern')) {
            <mat-error>Usa solo minúsculas, números y guiones simples.</mat-error>
          }
        </mat-form-field>
        @if (formError(); as message) {
          <p class="text-error text-sm" role="alert">{{ message }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="saving()">
          {{ saving() ? 'Guardando…' : 'Guardar' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export default class CategoryDialogComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(AdminApi);
  private readonly dialogRef =
    inject<MatDialogRef<CategoryDialogComponent, Category>>(MatDialogRef);
  protected readonly category = inject<Category | null>(MAT_DIALOG_DATA);

  protected readonly maxName = MAX_NAME;
  protected readonly maxSlug = MAX_SLUG;
  protected slugEdited = this.category !== null;
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly form = this.fb.group({
    name: [this.category?.name ?? '', [Validators.required, Validators.maxLength(MAX_NAME)]],
    slug: [
      this.category?.slug ?? '',
      [Validators.required, Validators.maxLength(MAX_SLUG), Validators.pattern(SLUG_PATTERN)],
    ],
  });

  constructor() {
    this.form.controls.name.valueChanges
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((name) => {
        if (!this.slugEdited) {
          this.form.controls.slug.setValue(slugify(name));
        }
      });
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    const request = {
      name: this.form.controls.name.value.trim(),
      slug: this.form.controls.slug.value,
    };
    this.saving.set(true);
    this.formError.set(null);
    const call = this.category
      ? this.api.updateCategory(this.category.id, request)
      : this.api.createCategory(request);
    call.subscribe({
      next: (saved) => this.dialogRef.close(saved),
      error: (error: unknown) => {
        const apiError = toApiError(error);
        this.saving.set(false);
        if (apiError.status === CONFLICT) {
          this.form.controls.slug.setErrors({ server: apiError.message });
        } else {
          this.formError.set(apiError.message);
        }
      },
    });
  }
}
