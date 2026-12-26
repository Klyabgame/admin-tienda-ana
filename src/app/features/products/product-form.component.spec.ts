import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../core/config/api.config';
import { CATEGORY, product } from '../../core/testing/fixtures';
import ProductFormComponent from './product-form.component';

describe('ProductFormComponent', () => {
  let fixture: ComponentFixture<ProductFormComponent>;
  let backend: HttpTestingController;
  let baseUrl: string;

  function setup(slug?: string): void {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    backend = TestBed.inject(HttpTestingController);
    baseUrl = TestBed.inject(API_BASE_URL);
    fixture = TestBed.createComponent(ProductFormComponent);
    if (slug) fixture.componentRef.setInput('slug', slug);
    fixture.detectChanges();
    backend.expectOne(`${baseUrl}/categories`).flush([CATEGORY]);
  }

  const form = () => fixture.componentInstance['form'];

  afterEach(() => backend.verify());

  it('genera el slug desde el nombre mientras no se edite a mano', () => {
    setup();
    form().controls.name.setValue('Crema Hidratante Ñandú');
    expect(form().controls.slug.value).toBe('crema-hidratante-nandu');
    form().controls.slug.setValue('mi-slug');
    fixture.componentInstance['onSlugInput']('mi-slug');
    form().controls.name.setValue('Otro nombre');
    expect(form().controls.slug.value).toBe('mi-slug');
  });

  it('crea el producto con categoryId y variantes sin id', () => {
    setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    form().patchValue({ name: 'Polo', slug: 'polo', price: 49.9, categoryId: CATEGORY.id });
    fixture.componentInstance['addVariant']();
    fixture.componentInstance['variants'].at(0).patchValue({ label: 'M', stock: 5 });

    fixture.componentInstance['submit']();
    const request = backend.expectOne(`${baseUrl}/admin/products`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toMatchObject({
      slug: 'polo',
      categoryId: 'c1',
      price: 49.9,
      variants: [{ kind: 'size', label: 'M', stock: 5 }],
    });
    expect(request.request.body.variants[0]).not.toHaveProperty('id');
    request.flush(product({ name: 'Polo' }));
    expect(navigate).toHaveBeenCalledWith(['/productos']);
  });

  it('no envía si hay etiquetas de variante repetidas', () => {
    setup();
    form().patchValue({ name: 'Polo', slug: 'polo', price: 10, categoryId: CATEGORY.id });
    const instance = fixture.componentInstance;
    instance['addVariant']();
    instance['addVariant']();
    instance['variants'].controls.forEach((group) => group.patchValue({ label: 'M' }));
    instance['submit']();
    backend.expectNone(`${baseUrl}/admin/products`);
    expect(form().controls.variants.hasError('duplicateLabels')).toBe(true);
  });

  it('muestra el 409 en el campo slug', () => {
    setup();
    form().patchValue({ name: 'Polo', slug: 'polo', price: 10, categoryId: CATEGORY.id });
    fixture.componentInstance['submit']();
    backend
      .expectOne(`${baseUrl}/admin/products`)
      .flush({ detail: 'El slug ya existe' }, { status: 409, statusText: 'Conflict' });
    expect(form().controls.slug.getError('server')).toBe('El slug ya existe');
  });

  it('al editar carga por slug y reenvía los id de las variantes con PUT', async () => {
    setup('colonia-fresca');
    const existing = product({
      variants: [{ id: 'v1', kind: 'volume', label: '100 ml', stock: 4, priceDelta: 5 }],
    });
    backend.expectOne(`${baseUrl}/products/colonia-fresca`).flush(existing);
    await fixture.whenStable();
    fixture.detectChanges();
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture.componentInstance['submit']();
    const request = backend.expectOne(`${baseUrl}/admin/products/p1`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body.variants).toEqual([
      { id: 'v1', kind: 'volume', label: '100 ml', stock: 4, priceDelta: 5 },
    ]);
    request.flush(existing);
  });
  describe('subida de imágenes', () => {
    const png = (name: string) => new File(['x'], name, { type: 'image/png' });
    const select = (...files: File[]) => {
      const input = document.createElement('input');
      input.type = 'file';
      Object.defineProperty(input, 'files', { value: files });
      fixture.componentInstance['onFilesSelected'](input);
    };
    const images = () => form().controls.images.value;

    beforeEach(() => {
      Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() });
      setup();
    });

    it('añade la url al formulario tras una subida correcta', () => {
      select(png('a.png'));
      backend
        .expectOne(`${baseUrl}/admin/images`)
        .flush({ fileId: 'f1', url: 'https://storage-app.orealy.xyz/f/f1' });
      expect(images()).toEqual(['https://storage-app.orealy.xyz/f/f1']);
      expect(form().controls.images.valid).toBe(true);
      expect(fixture.componentInstance['uploading']()).toBe(false);
    });

    it('sube de una en una', () => {
      select(png('a.png'), png('b.png'));
      const first = backend.expectOne(`${baseUrl}/admin/images`);
      backend.expectNone(`${baseUrl}/admin/images`);
      expect(fixture.componentInstance['uploading']()).toBe(true);
      first.flush({ fileId: 'f1', url: 'https://s/f/f1' });
      backend.expectOne(`${baseUrl}/admin/images`).flush({ fileId: 'f2', url: 'https://s/f/f2' });
      expect(images()).toEqual(['https://s/f/f1', 'https://s/f/f2']);
    });

    it.each([
      [400, { detail: 'Imagen ilegible' }, 'Imagen ilegible'],
      [503, null, 'El servicio de imágenes no está disponible, inténtalo más tarde.'],
    ])('muestra el error %i y permite reintentar', (status, body, message) => {
      select(png('a.png'));
      backend.expectOne(`${baseUrl}/admin/images`).flush(body, { status, statusText: 'Error' });
      const [upload] = fixture.componentInstance['uploads']();
      expect(upload.status).toBe('error');
      expect(upload.message).toBe(message);
      expect(images()).toEqual([]);

      fixture.componentInstance['retryUpload'](upload.id);
      backend.expectOne(`${baseUrl}/admin/images`).flush({ fileId: 'f1', url: 'https://s/f/f1' });
      expect(images()).toEqual(['https://s/f/f1']);
      expect(fixture.componentInstance['uploads']()).toEqual([]);
    });

    it('rechaza archivos inválidos sin subirlos', () => {
      select(new File(['x'], 'a.webp', { type: 'image/webp' }));
      backend.expectNone(`${baseUrl}/admin/images`);
      expect(fixture.componentInstance['uploads']()).toEqual([]);
    });

    it('respeta el cupo de 10 imágenes', () => {
      for (let i = 0; i < 9; i++) fixture.componentInstance['addImage']();
      select(png('a.png'), png('b.png'));
      backend.expectOne(`${baseUrl}/admin/images`);
      expect(fixture.componentInstance['uploads']()).toHaveLength(1);
      backend.expectNone(`${baseUrl}/admin/images`);
    });
  });
});
