import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanLoad, Route, Router, RouterStateSnapshot, UrlSegment, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { UserService } from '../../shared/services/user.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanLoad {

  constructor(private userService: UserService, private router: Router) { }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    if (!this.userService.isAuthenticated()) {
      // Store the current URL for redirect after login
      sessionStorage.setItem('redirectAfterLogin', state.url);
      this.router.navigateByUrl('/home');
      return false;
    }

    if (!!(this.userService.isAuthenticated() && route.data && this.userService.isEntitled(route.data['roles'])) === false) {
      this.router.navigateByUrl('/home');
      return false;
    }

    return true;
  }

  canLoad(
    route: Route,
    segments: UrlSegment[]): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    if (!this.userService.isAuthenticated()) {
      // Store the current URL for redirect after login
      const currentUrl = '/' + segments.map(s => s.path).join('/');
      sessionStorage.setItem('redirectAfterLogin', currentUrl);
      this.router.navigateByUrl('/home');
      return false;
    }

    if (!!(this.userService.isAuthenticated() && route.data && this.userService.isEntitled(route.data['roles'])) === false) {
      this.router.navigateByUrl('/home');
      return false;
    }

    return true;
  }
}
