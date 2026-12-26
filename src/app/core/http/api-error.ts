import { HttpErrorResponse } from '@angular/common/http';
import { ProblemDetails } from '../models/problem-details.model';

export interface ApiError {
  status: number;
  message: string;
  fieldErrors: Record<string, string>;
}

const NETWORK_ERROR_STATUS = 0;
const FIELD_SEPARATOR = ': ';

const FIXED_MESSAGES: Partial<Record<number, string>> = {
  [NETWORK_ERROR_STATUS]: 'No se pudo conectar con el servidor. Revisa tu conexión.',
  401: 'Tu sesión no es válida. Inicia sesión de nuevo.',
  403: 'No tienes permisos para realizar esta acción.',
  404: 'El recurso solicitado no existe.',
};
const SERVER_ERROR_MESSAGE = 'Ocurrió un error en el servidor. Inténtalo más tarde.';
const UNKNOWN_ERROR_MESSAGE = 'Ocurrió un error inesperado.';

function parseFieldErrors(errors: string[] | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  for (const entry of errors ?? []) {
    const index = entry.indexOf(FIELD_SEPARATOR);
    if (index > 0) {
      result[entry.slice(0, index)] = entry.slice(index + FIELD_SEPARATOR.length);
    }
  }
  return result;
}

export function toApiError(error: unknown): ApiError {
  if (!(error instanceof HttpErrorResponse)) {
    return { status: NETWORK_ERROR_STATUS, message: UNKNOWN_ERROR_MESSAGE, fieldErrors: {} };
  }
  const problem = (typeof error.error === 'object' ? error.error : null) as ProblemDetails | null;
  const fieldErrors = parseFieldErrors(problem?.errors);
  const fixed = FIXED_MESSAGES[error.status];
  if (fixed) {
    return { status: error.status, message: fixed, fieldErrors };
  }
  if (error.status >= 500) {
    return { status: error.status, message: SERVER_ERROR_MESSAGE, fieldErrors };
  }
  const detail = problem?.detail ?? problem?.title;
  const fieldSummary = Object.values(fieldErrors).join(' · ');
  return {
    status: error.status,
    message: [detail, fieldSummary].filter(Boolean).join(' — ') || UNKNOWN_ERROR_MESSAGE,
    fieldErrors,
  };
}
