import { HttpErrorResponse } from '@angular/common/http';
import { toApiError } from './api-error';

describe('toApiError', () => {
  it('separa los errores "campo: mensaje" de problem+json', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { detail: 'Datos inválidos', errors: ['variants[0].label: no puede estar vacío'] },
    });
    const result = toApiError(error);
    expect(result.fieldErrors).toEqual({ 'variants[0].label': 'no puede estar vacío' });
    expect(result.message).toContain('Datos inválidos');
  });

  it('usa un mensaje claro para 403 y para fallos de red', () => {
    expect(toApiError(new HttpErrorResponse({ status: 403 })).message).toContain('permisos');
    expect(toApiError(new HttpErrorResponse({ status: 0 })).message).toContain('conectar');
  });

  it('usa el detalle del servidor en un 409', () => {
    const error = new HttpErrorResponse({ status: 409, error: { detail: 'El slug ya existe' } });
    expect(toApiError(error).message).toBe('El slug ya existe');
  });
});
