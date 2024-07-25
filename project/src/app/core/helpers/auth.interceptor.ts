
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { UserService } from '../../shared/services/user.service';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { IError } from '../store/errors/error.reducer';

export const demoInterceptor: HttpInterceptorFn = (req, next) => {
  const userSrvc = inject(UserService);
  let router = inject(Router)
  let toastService = inject(MessageService)
  let errorMessage = '';


  let tokenData: any = userSrvc.getLoginData()
  // console.log({ tokenData });
  // console.log({ 'req': req.url });

  const authReq = req.url.includes('paypal') ? req : req.clone({
    setHeaders: {
      Authorization: `Bearer ${tokenData?.token}`
    }
  });

  return next(authReq).pipe(
    catchError((err: any) => {
      // console.log({ authReq });
      if (!req.url.includes('paypal')) {
        if (err instanceof HttpErrorResponse) {
          if (err.status === 401) {
            userSrvc.toastMessage('Unauthorized', 'error', 'Please login again.')
            userSrvc.clearLoginUser('true')
          } else {
            console.error('HTTP error:', err);
            userSrvc.setErrorMassage(err.error.message)
          }
        } else {
          console.error('unknown error:', err);
          userSrvc.setErrorMassage(err.error.message)
        }
      }
      return throwError(() => err);
    })
  );;
};