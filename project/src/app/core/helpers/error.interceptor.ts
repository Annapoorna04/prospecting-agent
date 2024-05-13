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
import { catchError, retry } from 'rxjs/operators';
import { MessageService } from 'primeng/api';
import { IErrorState, IError } from '../store/errors/error.reducer';
import { Store } from '@ngrx/store';
import { errorAction } from '../store/errors/error.actions';
import { UserService } from '../../shared/services/user.service';
import { Router } from '@angular/router';
import { LoadingSpinnerService } from '../../shared/services/loading-spinner.service';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {

  constructor(private store: Store<IErrorState>,private userService: UserService, private router: Router, private toastService: MessageService, private loadingService:LoadingSpinnerService) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(request)
      .pipe(
        catchError((error: HttpErrorResponse) => {
          this.loadingService.hideLoading();
          let errorMessage = '';
          if(error.status === 401) {
            this.toastService.add({
              summary: 'Unauthorized',
              severity: 'error',
              detail: 'Session expired, please login again.'
            });
            this.userService.clearLoginUser();
            this.router.navigate(['/login/company']);
            errorMessage = `Error: Invalid token`;
          }else if ( error.error instanceof ErrorEvent ) {
            // client-side error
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
            //console.log("pkpkp",errorMessage);
          } else {
            //console.log('Error Obj:', error);
            // server-side error
            const newError: IError = {
              name: error.name,
              message: error.message,
              url: error.url,
              ok: error.ok,
              status: error.status,
              statusText: error.statusText,
              when: new Date()
            }
            //console.log(newError,"=>>>>>pkpkp");
            this.store.dispatch(errorAction(newError));
            this.userService.setErrorMassage(error.error.message)
            errorMessage = `Error Status: ${error.status}\nMessage: ${error.message}`;
          }
          //console.log(errorMessage);
          return throwError(errorMessage);
        })
      );
  }
}

export const errorInterceptorProviders = [
  { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true }
];
