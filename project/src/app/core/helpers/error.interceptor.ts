import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse,
  HTTP_INTERCEPTORS
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MessageService } from 'primeng/api';
import { IErrorState, IError } from '../store/errors/error.reducer';
import { Store } from '@ngrx/store';
import { errorAction } from '../store/errors/error.actions';
import { UserService } from '../../shared/services/user.service';
import { Router } from '@angular/router';
import { LoadingSpinnerService } from '../../shared/services/loading-spinner.service';
@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(private store: Store<IErrorState>, private userService: UserService, private router: Router, private toastService: MessageService, private loadingService: LoadingSpinnerService) { }
  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(request)
      .pipe(
        catchError((error: HttpErrorResponse) => {
          this.loadingService.hideLoading();
          let errorMessage = '';
          if (error.status === 401) {
            const currentUrl = this.router.url;
            if (!currentUrl.includes('/home') && !currentUrl.includes('/login')) {
              this.userService.clearLoginUser();
              setTimeout(() => {
                const newUrl = this.router.url;
                if (!newUrl.includes('/home') && !newUrl.includes('/login')) {
                  this.router.navigate([ '/home' ]);
                }
              }, 150);
            }
            errorMessage = `Error: Invalid token`;
          } else if (error.error instanceof ErrorEvent) {
            const newError: IError = {
              name: error.name,
              message: error.message,
              url: error.url,
              ok: error.ok,
              status: error.status,
              statusText: error.statusText,
              when: new Date()
            }
            this.store.dispatch(errorAction(newError));
            errorMessage = `Error: ${error.error.message}`;
            this.userService.setErrorMassage(errorMessage)
          } else {
            const newError: IError = {
              name: error.name,
              message: error.message,
              url: error.url,
              ok: error.ok,
              status: error.status,
              statusText: error.statusText,
              when: new Date()
            }
            this.store.dispatch(errorAction(newError));
            this.userService.setErrorMassage(error.error.message)
            errorMessage = `Error Status: ${error.status}\nMessage: ${error.message}`;
          }
          return throwError(errorMessage);
        })
      );
  }
}
export const errorInterceptorProviders = [
  { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true }
];
