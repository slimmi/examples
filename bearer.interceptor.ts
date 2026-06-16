import type { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, filter, finalize, Subject, switchMap, take, throwError } from 'rxjs';
import { CredentialService } from './credential.service';

let isRefreshingToken = false;
const tokenSubject = new Subject<string | null>();

export const bearerInterceptor: HttpInterceptorFn = (req, next) => {
  const apiService = inject(ApiService);
  const credential = inject(CredentialService);
  const token = credential.getToken();

  return next(token ? requestWithToken(req, token) : req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        const api = new URL(error.url || '');

        if (apiService.getUrl('auth/refresh') === api.pathname) {
          credential.logout();
          return throwError(() => 'Token expired');
        }

        if (!isRefreshingToken) {
          isRefreshingToken = true;

          tokenSubject.next(null);

          return credential.refresh().pipe(
            switchMap((data) => {
              const token = data.access_token;

              if (token) {
                tokenSubject.next(token);
                return next(requestWithToken(req, token));
              }

              credential.logout();
              return throwError(() => 'Token expired');
            }),
            finalize(() => {
              isRefreshingToken = false;
            }),
          );
        } else {
          return tokenSubject.pipe(
            filter((token) => token !== null),
            take(1),
            switchMap((token) => next(requestWithToken(req, token))),
          );
        }
      }

      return throwError(() => error);
    }),
  );
};

function requestWithToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({
    headers: req.headers.append('Authorization', `Bearer ${token}`),
  });
}
