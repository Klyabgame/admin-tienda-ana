import { HttpErrorResponse } from '@angular/common/http';
import { ProblemDetails } from '../../core/models/problem-details.model';
import { toApiError } from '../../core/http/api-error';

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png'];
const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png'];

const SERVICE_UNAVAILABLE_MESSAGE =
  'El servicio de imágenes no está disponible, inténtalo más tarde.';
const TOO_LARGE_MESSAGE = 'La imagen pesa más de 10 MB.';
const INVALID_IMAGE_MESSAGE = 'Imagen inválida.';

export function validateImageFile(file: File, remainingSlots: number): string | null {
  if (remainingSlots <= 0) {
    return 'Ya alcanzaste el máximo de imágenes por producto.';
  }
  const name = file.name.toLowerCase();
  const validExtension = ACCEPTED_EXTENSIONS.some((extension) => name.endsWith(extension));
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type) || !validExtension) {
    return `"${file.name}": solo se admiten imágenes JPEG o PNG.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `"${file.name}": ${TOO_LARGE_MESSAGE}`;
  }
  if (file.size === 0) {
    return `"${file.name}": el archivo está vacío.`;
  }
  return null;
}

export function uploadErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return toApiError(error).message;
  }
  switch (error.status) {
    case 400: {
      const problem = (
        typeof error.error === 'object' ? error.error : null
      ) as ProblemDetails | null;
      return problem?.detail ?? INVALID_IMAGE_MESSAGE;
    }
    case 413:
      return TOO_LARGE_MESSAGE;
    case 502:
    case 503:
      return SERVICE_UNAVAILABLE_MESSAGE;
    default:
      return toApiError(error).message;
  }
}
