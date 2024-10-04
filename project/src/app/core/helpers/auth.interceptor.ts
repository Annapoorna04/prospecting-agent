
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { UserService } from '../../shared/services/user.service';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

export const demoInterceptor: HttpInterceptorFn = (req, next) => {
  const userSrvc = inject(UserService);
  let tokenData: any = userSrvc.getLoginData()

  const authReq = req.url.includes('paypal') ? req : req.clone({
    setHeaders: {
      Authorization: `Bearer ${tokenData?.token}`
    }
  });

  return next(authReq).pipe(
    catchError((err: any) => {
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