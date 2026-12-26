import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { AdminApi } from '../../core/api/admin.api';
import { CatalogApi } from '../../core/api/catalog.api';
import { ApiError, toApiError } from '../../core/http/api-error';
import {
  Product,
  ProductRequest,
  VARIANT_KIND_LABELS,
  VariantKind,
  VariantRequest,
} from '../../core/models/catalog.model';
import { ConfirmService } from '../../core/ui/confirm.service';
import { Notifier } from '../../core/ui/notifier.service';
import { HasUnsavedChanges } from '../../core/ui/unsaved-changes.guard';
import { StateMessageComponent } from '../../shared/components/state-message.component';
import { resolveImageUrl } from '../../shared/utils/image-url';
import { SLUG_PATTERN, slugify } from '../../shared/utils/slug';
import {
  ACCEPTED_IMAGE_TYPES,
  uploadErrorMessage,
  validateImageFile,
} from '../../shared/utils/image-upload';
import {
  imagePathValidator,
  moneyValidator,
  uniqueLabelsValidator,
} from '../../shared/utils/validators';

const LIMITS = {
  slug: 120,
  name: 160,
  description: 2000,
  imageUrl: 255,
  images: 10,
  variants: 50,
  label: 60,
} as const;
interface ImageUpload {
  id: number;
  file: File;
  previewUrl: string;
  status: 'queued' | 'uploading' | 'error';
  message: string | null;
}

const DEFAULT_COLOR = '#000000';
const KINDS = Object.keys(VARIANT_KIND_LABELS) as VariantKind[];

type VariantGroup = FormGroup<{
  id: FormControl<string | null>;
  kind: FormControl<VariantKind>;
  label: FormControl<string>;
  stock: FormControl<number | null>;
  colorHex: FormControl<string>;
  priceDelta: FormControl<number | null>;
}>;

@Component({
  selector: 'app-product-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    StateMessageComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-form.component.html',
  host: { '(window:beforeunload)': 'warnBeforeUnload($event)' },
})
export default class ProductFormComponent implements HasUnsavedChanges {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly catalog = inject(CatalogApi);
  private readonly admin = inject(AdminApi);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  private readonly notifier = inject(Notifier);
  private readonly destroyRef = inject(DestroyRef);

  readonly slug = input<string>();

  protected readonly limits = LIMITS;
  protected readonly kinds = KINDS.map((value) => ({ value, label: VARIANT_KIND_LABELS[value] }));

  protected readonly form = this.fb.group({
    name: this.fb.control('', [Validators.required, Validators.maxLength(LIMITS.name)]),
    slug: this.fb.control('', [
      Validators.required,
      Validators.maxLength(LIMITS.slug),
      Validators.pattern(SLUG_PATTERN),
    ]),
    description: this.fb.control('', Validators.maxLength(LIMITS.description)),
    price: new FormControl<number | null>(null, [Validators.required, moneyValidator(false)]),
    categoryId: this.fb.control('', Validators.required),
    featured: this.fb.control(false),
    images: this.fb.array<FormControl<string>>([], Validators.maxLength(LIMITS.images)),
    variants: this.fb.array<VariantGroup>(
      [],
      [Validators.maxLength(LIMITS.variants), uniqueLabelsValidator],
    ),
  });

  protected readonly isEdit = computed(() => this.slug() !== undefined);
  protected readonly categories = rxResource({ stream: () => this.catalog.categories() });
  protected readonly existing = rxResource({
    params: () => this.slug(),
    stream: ({ params }) => this.catalog.product(params),
  });

  protected readonly acceptedTypes = ACCEPTED_IMAGE_TYPES.join(',');
  protected readonly uploads = signal<ImageUpload[]>([]);
  protected readonly liveMessage = signal('');
  protected readonly dragging = signal(false);
  protected readonly uploading = computed(() =>
    this.uploads().some((upload) => upload.status !== 'error'),
  );
  private nextUploadId = 0;
  private activeUpload: Subscription | null = null;

  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly loadError = computed(() => toApiError(this.existing.error()).message);
  private readonly slugEdited = signal(false);
  private editingId: string | null = null;
  private saved = false;

  constructor() {
    this.form.controls.name.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((name) => {
        if (!this.isEdit() && !this.slugEdited()) {
          this.form.controls.slug.setValue(slugify(name));
        }
      });

    effect(() => {
      const product = this.existing.value();
      if (product) {
        untracked(() => this.populate(product));
      }
    });

    this.destroyRef.onDestroy(() => {
      this.activeUpload?.unsubscribe();
      this.uploads().forEach((upload) => URL.revokeObjectURL(upload.previewUrl));
    });
  }

  protected get images(): FormArray<FormControl<string>> {
    return this.form.controls.images;
  }

  protected get variants(): FormArray<VariantGroup> {
    return this.form.controls.variants;
  }

  canLeave(): boolean | Observable<boolean> {
    if (this.saved) {
      return true;
    }
    if (this.uploading()) {
      return this.confirm.confirm({
        title: 'Subidas en curso',
        message: 'Hay imágenes subiéndose. Si sales ahora se perderán.',
        confirmLabel: 'Salir de todos modos',
      });
    }
    if (!this.form.dirty) {
      return true;
    }
    return this.confirm.confirm({
      title: 'Cambios sin guardar',
      message: 'Si sales ahora perderás los cambios del formulario.',
      confirmLabel: 'Salir sin guardar',
    });
  }

  protected onSlugInput(value: string): void {
    this.slugEdited.set(value !== '');
  }

  protected warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.uploading()) {
      event.preventDefault();
    }
  }

  protected get remainingImageSlots(): number {
    return LIMITS.images - this.images.length - this.uploads().length;
  }

  protected onFilesSelected(input: HTMLInputElement): void {
    this.enqueueFiles(Array.from(input.files ?? []));
    input.value = '';
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.enqueueFiles(Array.from(event.dataTransfer?.files ?? []));
  }

  protected retryUpload(id: number): void {
    this.patchUpload(id, { status: 'queued', message: null });
    this.processQueue();
  }

  protected removeUpload(id: number): void {
    const upload = this.uploads().find((item) => item.id === id);
    if (!upload) return;
    if (upload.status === 'uploading') {
      this.activeUpload?.unsubscribe();
      this.activeUpload = null;
    }
    URL.revokeObjectURL(upload.previewUrl);
    this.uploads.update((items) => items.filter((item) => item.id !== id));
    this.processQueue();
  }

  protected addImage(): void {
    this.images.push(this.createImage());
    this.images.markAsDirty();
  }

  protected removeImage(index: number): void {
    this.images.removeAt(index);
    this.images.markAsDirty();
  }

  protected moveImage(from: number, to: number): void {
    if (to < 0 || to >= this.images.length) return;
    const control = this.images.at(from);
    this.images.removeAt(from);
    this.images.insert(to, control);
    this.images.markAsDirty();
  }

  protected dropImage(event: CdkDragDrop<unknown>): void {
    this.moveImage(event.previousIndex, event.currentIndex);
  }

  protected previewUrl(control: AbstractControl<string>): string | null {
    return control.valid && control.value ? resolveImageUrl(control.value) : null;
  }

  protected addVariant(): void {
    this.variants.push(this.createVariant());
    this.variants.markAsDirty();
  }

  protected removeVariant(index: number): void {
    this.variants.removeAt(index);
    this.variants.markAsDirty();
  }

  protected isColor(group: VariantGroup): boolean {
    return group.controls.kind.value === 'color';
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.formError.set('Revisa los campos marcados antes de guardar.');
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    const request = this.buildRequest();
    const call =
      this.editingId === null
        ? this.admin.createProduct(request)
        : this.admin.updateProduct(this.editingId, request);
    call.subscribe({
      next: (product) => {
        this.saved = true;
        this.notifier.show(
          this.editingId === null ? `Producto "${product.name}" creado.` : 'Cambios guardados.',
        );
        void this.router.navigate(['/productos']);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.showServerError(toApiError(error));
      },
    });
  }

  private enqueueFiles(files: File[]): void {
    const accepted: ImageUpload[] = [];
    const rejections: string[] = [];
    for (const file of files) {
      const error = validateImageFile(file, this.remainingImageSlots - accepted.length);
      if (error) {
        rejections.push(error);
        continue;
      }
      accepted.push({
        id: this.nextUploadId++,
        file,
        previewUrl: URL.createObjectURL(file),
        status: 'queued',
        message: null,
      });
    }
    if (rejections.length > 0) {
      const message = [...new Set(rejections)].join(' ');
      this.notifier.show(message);
      this.liveMessage.set(message);
    }
    if (accepted.length > 0) {
      this.uploads.update((items) => [...items, ...accepted]);
      this.processQueue();
    }
  }

  private processQueue(): void {
    if (this.activeUpload) return;
    const next = this.uploads().find((upload) => upload.status === 'queued');
    if (!next) return;
    this.patchUpload(next.id, { status: 'uploading' });
    this.liveMessage.set(`Subiendo ${next.file.name}…`);
    this.activeUpload = this.admin.uploadImage(next.file).subscribe({
      next: ({ url }) => {
        this.activeUpload = null;
        URL.revokeObjectURL(next.previewUrl);
        this.uploads.update((items) => items.filter((item) => item.id !== next.id));
        this.images.push(this.createImage(url));
        this.images.markAsDirty();
        this.liveMessage.set(`Imagen ${next.file.name} lista.`);
        this.processQueue();
      },
      error: (error: unknown) => {
        this.activeUpload = null;
        const message = uploadErrorMessage(error);
        this.patchUpload(next.id, { status: 'error', message });
        this.notifier.show(message);
        this.liveMessage.set(`Error al subir ${next.file.name}: ${message}`);
        this.processQueue();
      },
    });
  }

  private patchUpload(id: number, changes: Partial<ImageUpload>): void {
    this.uploads.update((items) =>
      items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    );
  }

  private createVariant(source?: Product['variants'][number]): VariantGroup {
    const group: VariantGroup = this.fb.group({
      id: new FormControl<string | null>(source?.id ?? null),
      kind: this.fb.control<VariantKind>(source?.kind ?? 'size'),
      label: this.fb.control(source?.label ?? '', [
        Validators.required,
        Validators.maxLength(LIMITS.label),
      ]),
      stock: new FormControl<number | null>(source?.stock ?? 0, [
        Validators.required,
        Validators.min(0),
        Validators.pattern(/^\d+$/),
      ]),
      colorHex: this.fb.control(
        source?.colorHex ?? DEFAULT_COLOR,
        Validators.pattern(/^#[0-9a-fA-F]{6}$/),
      ),
      priceDelta: new FormControl<number | null>(source?.priceDelta ?? null, moneyValidator(true)),
    });
    const syncColor = (kind: VariantKind) =>
      kind === 'color' ? group.controls.colorHex.enable() : group.controls.colorHex.disable();
    syncColor(group.controls.kind.value);
    group.controls.kind.valueChanges.subscribe(syncColor);
    return group;
  }

  private createImage(value = ''): FormControl<string> {
    return this.fb.control(value, [
      Validators.required,
      imagePathValidator,
      Validators.maxLength(LIMITS.imageUrl),
    ]);
  }

  private populate(product: Product): void {
    this.editingId = product.id;
    this.slugEdited.set(true);
    this.images.clear();
    this.variants.clear();
    product.images.forEach((image) => this.images.push(this.createImage(image)));
    product.variants.forEach((variant) => this.variants.push(this.createVariant(variant)));
    this.form.patchValue({
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price,
      categoryId: product.category.id,
      featured: product.featured,
    });
    this.form.markAsPristine();
  }

  private buildRequest(): ProductRequest {
    const value = this.form.getRawValue();
    return {
      slug: value.slug,
      name: value.name.trim(),
      description: value.description,
      price: value.price ?? 0,
      categoryId: value.categoryId,
      featured: value.featured,
      images: value.images.map((image) => image.trim()),
      variants: this.variants.controls.map((group): VariantRequest => {
        const raw = group.getRawValue();
        return {
          ...(raw.id && this.editingId ? { id: raw.id } : {}),
          kind: raw.kind,
          label: raw.label.trim(),
          stock: raw.stock ?? 0,
          ...(raw.kind === 'color' ? { colorHex: raw.colorHex } : {}),
          ...(raw.priceDelta !== null ? { priceDelta: raw.priceDelta } : {}),
        };
      }),
    };
  }

  private showServerError(error: ApiError): void {
    const slugConflict = error.status === 409;
    if (slugConflict) {
      this.form.controls.slug.setErrors({ server: error.message });
      this.form.controls.slug.markAsTouched();
      this.formError.set(null);
      return;
    }
    for (const [field, message] of Object.entries(error.fieldErrors)) {
      this.form.get(field)?.setErrors({ server: message });
    }
    this.formError.set(error.message);
  }
}
