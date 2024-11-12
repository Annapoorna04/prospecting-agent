
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { UserService } from '../../shared/services/user.service';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

let refreshingToken$;

export const demoInterceptor: HttpInterceptorFn = (req, next) => {
  const userSrvc = inject(UserService);
  let tokenData: any = userSrvc.getToken()
  let refreshToken: any = userSrvc.getRefreshToken();
  const authReq = req.url.includes('paypal') ? req : req.clone({
    setHeaders: {
      Authorization: `Bearer ${tokenData}`
    }
  });

  return next(authReq).pipe(
    catchError((err: any) => {
      if (!req.url.includes('paypal')) {
        if (err instanceof HttpErrorResponse) {
          if (err.status === 401) {
            return userSrvc.getNewToken(refreshToken).pipe(
              switchMap((newToken: any) => {
                userSrvc.saveToken(newToken.data); // Save the new access token

                // Retry the original request with the new token
                const clonedRequest = authReq.clone({
                  setHeaders: { Authorization: `Bearer ${newToken.data}` }
                });
                return next(clonedRequest);
              }),
              catchError((refreshError) => {
                // If token refresh fails, log out and notify the user
                userSrvc.toastMessage('Unauthorized', 'error', 'Please login again.');
                userSrvc.clearLoginUser('true');
                return throwError(() => refreshError);
              })
            );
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