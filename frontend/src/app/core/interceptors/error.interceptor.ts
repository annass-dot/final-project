import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

/**
 * Global error interceptor: runs for every HTTP call made through HttpClient.
 * - On 401 (expired/invalid token) it logs the user out and bounces to /login,
 *   so components never have to special-case auth expiry themselves.
 * - Every other error is logged once here and then re-thrown, so the calling
 *   component's own `error:` callback still runs and can show a message.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && req.url.startsWith(environment.apiUrl)) {
        if (error.status === 401 && authService.isLoggedIn()) {
          authService.logout();
          router.navigate(['/login']);
        } else if (error.status === 0) {
          console.error('Network error: could not reach the API.');
        } else {
          console.error(`API error ${error.status} on ${req.method} ${req.url}:`, error.error?.message);
        }
      }
      return throwError(() => error);
    })
  );
};
