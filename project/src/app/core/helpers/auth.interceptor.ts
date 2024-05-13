import { Injectable, Injector } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HTTP_INTERCEPTORS
} from '@angular/common/http';
import { catchError, Observable, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { UserService } from '../../shared/services/user.service';
import { environment } from '../../../environments/environment';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(private injector: Injector, private userService: UserService) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    //console.log('Test Interceptor!');
    let authReq = request;
    /**
     * Clone Request with adding Token
     */
    const token = this.userService.getToken();

    if (token != null) {
      authReq = request.clone({ headers: request.headers.append(environment.tokenHeaderKey, `Bearer ${token}`) });
      // authReq = request.clone({ setHeaders: { 'Authorization': `Bearer ${token}` }});
    }

    return next.handle(authReq)
      .pipe(catchError(error => {
        /**
         * If Request response status is 'UNAUTHORIZED'
         * signout user and redirect to login page
         */
        if ( error?.error?.error.status === 'UNAUTHORIZED' ) {
          this.userService.clearLoginUser();
          this.injector.get(Router).navigateByUrl('/');
        }
        return throwError(error.error);
      }));
  }
}

export const authInterceptorProviders = [
  { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
];
