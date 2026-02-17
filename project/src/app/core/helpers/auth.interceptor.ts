import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { UserService } from '../../shared/services/user.service';
import { inject } from '@angular/core';
import { catchError, Observable, switchMap, tap, throwError } from 'rxjs';
import { shareReplay } from 'rxjs/operators';
import { Router } from '@angular/router';
let refreshingToken$: Observable<any> | null;
export const demoInterceptor: HttpInterceptorFn = (req, next) => {
  const userSrvc = inject(UserService);
  const tokenData = userSrvc.getToken();
  const refreshToken = userSrvc.getRefreshToken();
  const router = inject(Router)
  const authReq = req.url.includes('paypal') || req.url.includes('openai.com')
    ? req
    : req.clone({
      setHeaders: {
        Authorization: `Bearer ${tokenData}`
      }
    });
  return next(authReq).pipe(
    catchError((err: any) => {
      if (!req.url.includes('paypal') && !req.url.includes('openai.com') && err instanceof HttpErrorResponse && err.status === 401) {
        // If there's already a token refresh in progress, wait for it
        if (refreshToken) {
          if (!refreshingToken$) {
            // If no refresh is in progress, initiate one
            refreshingToken$ = userSrvc.getNewToken(refreshToken).pipe(
              tap((newToken: any) => {
                userSrvc.saveToken(newToken.data); // Save the new access token
                refreshingToken$ = null; // Reset once completed
              }),
              catchError((refreshError) => {
                // If token refresh fails, log out and notify the user
                userSrvc.clearLoginUser('error', refreshError.error.message);
                refreshingToken$ = null;
                router.navigate(['/home']);
                return throwError(() => refreshError);
              }),
              shareReplay(1)
            );
          }

          // Wait for the token refresh to complete, then retry the original request
          return refreshingToken$.pipe(
            switchMap((newToken: any) => {
              const clonedRequest = authReq.clone({
                setHeaders: { Authorization: `Bearer ${newToken.data}` }
              });
              return next(clonedRequest);
            })
          );
        } else {
          const currentUrl = router.url;
          if (!currentUrl.includes('/home') && !currentUrl.includes('/login')) {
            userSrvc.clearLoginUser()
            setTimeout(() => {
              if (!router.url.includes('/home') && !router.url.includes('/login')) {
                router.navigate([ '/home' ]);
              }
            }, 100)
          } else {
            userSrvc.clearLoginUser()
          }
        }
      } else if (err instanceof HttpErrorResponse) {
        console.error('HTTP error:', err);
        userSrvc.setErrorMassage(err.error.message);
      } else {
        console.error('unknown error:', err);
        userSrvc.setErrorMassage(err.error.message);
      }
      return throwError(() => err);
    })
  );
};
