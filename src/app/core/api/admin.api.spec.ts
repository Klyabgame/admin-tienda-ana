import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../config/api.config';
import { AdminApi } from './admin.api';

describe('AdminApi.uploadImage', () => {
  it('envía multipart con el campo file, sin forzar Content-Type, y devuelve fileId y url', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const backend = TestBed.inject(HttpTestingController);
    const baseUrl = TestBed.inject(API_BASE_URL);
    const file = new File(['x'], 'foto.png', { type: 'image/png' });
    let result: unknown;

    TestBed.inject(AdminApi)
      .uploadImage(file)
      .subscribe((response) => (result = response));

    const request = backend.expectOne(`${baseUrl}/admin/images`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect((request.request.body as FormData).getAll('file')).toHaveLength(1);
    expect((request.request.body as FormData).get('file')).toBeInstanceOf(File);
    expect(request.request.headers.has('Content-Type')).toBe(false);
    request.flush({ fileId: 'f1', url: 'https://storage-app.orealy.xyz/f/f1' });
    expect(result).toEqual({ fileId: 'f1', url: 'https://storage-app.orealy.xyz/f/f1' });
    backend.verify();
  });
});
