import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ToastService } from '../services/toast.service';

/**
 * Global error interceptor: surfaces network, permission, rate-limit and server
 * errors as toasts, then re-throws so the calling component can still react
 * (e.g. show inline form errors). 401s are handled by the auth interceptor.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && req.url.startsWith(environment.apiUrl)) {
        if (error.status === 0) {
          toast.error('Cannot reach the server. Check your connection and try again.');
        } else if (error.status === 403) {
          toast.error(error.error?.message || 'You do not have permission to do that.');
        } else if (error.status === 429) {
          toast.error(error.error?.message || 'Too many requests. Please slow down.');
        } else if (error.status >= 500) {
          toast.error('Something went wrong on our side. Please try again.');
        }
      }
      return throwError(() => error);
    })
  );
};
