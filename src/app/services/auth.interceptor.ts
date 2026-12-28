import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AuthStorageService } from './auth-storage.service';
import { ToastService } from './toast.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(
    private authStorage: AuthStorageService,
    private router: Router,
    private toastService: ToastService
  ) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const isApiRequest = request.url.startsWith(environment.apiRootURL);
    const hadStoredToken = isApiRequest && !!localStorage.getItem('token');
    const token = isApiRequest ? this.authStorage.getToken() : null;

    if (hadStoredToken && !token) {
      void this.toastService.presentToastErrror('Your session has expired. Please sign in again.');
      if (this.router.url !== '/login') {
        void this.router.navigateByUrl('/login');
      }
    }

    const authorizedRequest = token && !request.headers.has('Authorization')
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request;

    return next.handle(authorizedRequest).pipe(
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401 && token) {
          this.authStorage.clearSession();
          void this.toastService.presentToastErrror('Your session has expired. Please sign in again.');
          if (this.router.url !== '/login') {
            void this.router.navigateByUrl('/login');
          }
        }
        return throwError(() => error);
      })
    );
  }
}
