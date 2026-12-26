import { HttpErrorResponse } from '@angular/common/http';
import { MAX_IMAGE_BYTES, uploadErrorMessage, validateImageFile } from './image-upload';

const file = (name: string, type: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type });

describe('validateImageFile', () => {
  it('acepta JPEG y PNG', () => {
    expect(validateImageFile(file('a.jpg', 'image/jpeg'), 1)).toBeNull();
    expect(validateImageFile(file('a.JPEG', 'image/jpeg'), 1)).toBeNull();
    expect(validateImageFile(file('a.png', 'image/png'), 1)).toBeNull();
  });

  it('rechaza tipo o extensión no admitidos', () => {
    expect(validateImageFile(file('a.webp', 'image/webp'), 1)).toContain('JPEG o PNG');
    expect(validateImageFile(file('a.gif', 'image/png'), 1)).toContain('JPEG o PNG');
    expect(validateImageFile(file('a.png', 'application/pdf'), 1)).toContain('JPEG o PNG');
  });

  it('rechaza más de 10 MB', () => {
    expect(validateImageFile(file('a.png', 'image/png', MAX_IMAGE_BYTES + 1), 1)).toContain(
      '10 MB',
    );
    expect(validateImageFile(file('a.png', 'image/png', MAX_IMAGE_BYTES), 1)).toBeNull();
  });

  it('rechaza si no queda cupo', () => {
    expect(validateImageFile(file('a.png', 'image/png'), 0)).toContain('máximo');
  });
});

describe('uploadErrorMessage', () => {
  const http = (status: number, error: unknown = null) => new HttpErrorResponse({ status, error });

  it('usa el detail del 400', () => {
    expect(uploadErrorMessage(http(400, { detail: 'No es una imagen real' }))).toBe(
      'No es una imagen real',
    );
  });

  it('mapea 413, 502 y 503', () => {
    expect(uploadErrorMessage(http(413))).toContain('10 MB');
    expect(uploadErrorMessage(http(502))).toContain('servicio de imágenes no está disponible');
    expect(uploadErrorMessage(http(503))).toContain('servicio de imágenes no está disponible');
  });
});
