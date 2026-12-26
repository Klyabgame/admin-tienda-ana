import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { filter, forkJoin, map, switchMap } from 'rxjs';
import { AdminApi } from '../../core/api/admin.api';
import { CatalogApi } from '../../core/api/catalog.api';
import { toApiError } from '../../core/http/api-error';
import { Category } from '../../core/models/catalog.model';
import { ConfirmService } from '../../core/ui/confirm.service';
import { Notifier } from '../../core/ui/notifier.service';
import { StateMessageComponent } from '../../shared/components/state-message.component';
import CategoryDialogComponent from './category-dialog.component';

const CONFLICT = 409;

interface CategoryRow extends Category {
  productCount: number;
}

@Component({
  selector: 'app-categories',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    StateMessageComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto flex max-w-4xl flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-xl font-medium">Categorías</h2>
        <button mat-flat-button type="button" (click)="openDialog(null)">
          <mat-icon fontIcon="add" />
          Nueva categoría
        </button>
      </div>

      <div class="border-outline-variant overflow-x-auto rounded-xl border">
        @if (data.isLoading()) {
          <mat-progress-bar mode="indeterminate" aria-label="Cargando categorías" />
        }
        @if (data.error()) {
          <app-state-message
            icon="error"
            tone="error"
            title="No se pudieron cargar las categorías"
            [message]="errorMessage()"
          >
            <button mat-stroked-button type="button" (click)="data.reload()">Reintentar</button>
          </app-state-message>
        } @else if (data.hasValue() && rows().length === 0) {
          <app-state-message
            icon="category"
            title="Aún no hay categorías"
            message="Crea la primera."
          />
        } @else if (data.hasValue()) {
          <table mat-table [dataSource]="rows()" aria-label="Lista de categorías">
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Nombre</th>
              <td mat-cell *matCellDef="let row">{{ row.name }}</td>
            </ng-container>
            <ng-container matColumnDef="slug">
              <th mat-header-cell *matHeaderCellDef>Slug</th>
              <td mat-cell *matCellDef="let row">{{ row.slug }}</td>
            </ng-container>
            <ng-container matColumnDef="productCount">
              <th mat-header-cell *matHeaderCellDef>Productos</th>
              <td mat-cell *matCellDef="let row">{{ row.productCount }}</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef><span class="sr-only">Acciones</span></th>
              <td mat-cell *matCellDef="let row" class="whitespace-nowrap">
                <button
                  mat-icon-button
                  type="button"
                  [attr.aria-label]="'Editar ' + row.name"
                  (click)="openDialog(row)"
                >
                  <mat-icon fontIcon="edit" />
                </button>
                <button
                  mat-icon-button
                  type="button"
                  [attr.aria-label]="'Eliminar ' + row.name"
                  (click)="remove(row)"
                >
                  <mat-icon fontIcon="delete" />
                </button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        }
      </div>
    </div>
  `,
})
export default class CategoriesComponent {
  private readonly catalog = inject(CatalogApi);
  private readonly admin = inject(AdminApi);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmService);
  private readonly notifier = inject(Notifier);

  protected readonly columns = ['name', 'slug', 'productCount', 'actions'];
  protected readonly data = rxResource({
    stream: () =>
      forkJoin({
        categories: this.catalog.categories(),
        products: this.catalog.allProducts(),
      }).pipe(
        map(({ categories, products }): CategoryRow[] =>
          categories.map((category) => ({
            ...category,
            productCount: products.filter((product) => product.category.id === category.id).length,
          })),
        ),
      ),
  });
  protected readonly rows = computed(() => (this.data.hasValue() ? this.data.value() : []));
  protected readonly errorMessage = computed(() => toApiError(this.data.error()).message);

  protected openDialog(category: Category | null): void {
    this.dialog
      .open<CategoryDialogComponent, Category | null, Category>(CategoryDialogComponent, {
        data: category,
        width: '28rem',
      })
      .afterClosed()
      .pipe(filter((saved): saved is Category => saved !== undefined))
      .subscribe((saved) => {
        this.notifier.show(
          category ? 'Categoría actualizada.' : `Categoría "${saved.name}" creada.`,
        );
        this.data.reload();
      });
  }

  protected remove(category: CategoryRow): void {
    this.confirm
      .confirm({
        title: 'Eliminar categoría',
        message: `¿Eliminar "${category.name}"? Esta acción no se puede deshacer.`,
        confirmLabel: 'Eliminar',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.admin.deleteCategory(category.id)),
      )
      .subscribe({
        next: () => {
          this.notifier.show('Categoría eliminada.');
          this.data.reload();
        },
        error: (error: unknown) =>
          this.notifier.show(
            error instanceof HttpErrorResponse && error.status === CONFLICT
              ? 'No se puede eliminar: la categoría tiene productos. Primero mueve o elimina sus productos.'
              : toApiError(error).message,
          ),
      });
  }
}
