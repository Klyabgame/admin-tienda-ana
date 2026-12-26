import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { AUTH_PATHS, AuthService } from './auth.service';

const UNAUTHORIZED = 401;

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const baseUrl = inject(API_BASE_URL);

  const isAuthPath = AUTH_PATHS.some((path) => request.url === `${baseUrl}${path}`);
  if (!request.url.startsWith(baseUrl) || isAuthPath) {
    return next(request);
  }

  const withToken = (source: HttpRequest<unknown>) => {
    const token = auth.accessToken();
    return token ? source.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : source;
  };

  return next(withToken(request)).pipe(
    catchError((error: unknown) => {
      if (
        !(error instanceof HttpErrorResponse) ||
        error.status !== UNAUTHORIZED ||
        !auth.isAuthenticated()
      ) {
        return throwError(() => error);
      }
      return auth.refresh().pipe(
        catchError(() => {
          auth.expireSession();
          return throwError(() => error);
        }),
        switchMap(() => next(withToken(request))),
      );
    }),
  );
};
