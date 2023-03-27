import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, CanLoad, Route, Router, RouterStateSnapshot, UrlSegment, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { UserService } from 'src/app/shared/services/user.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate, CanLoad {

  constructor(private userService: UserService, private router: Router) { }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
      if (!this.userService.isAuthenticated()) {
        this.router.navigate(['/home']);
        return false;
      }

      if ( !!(this.userService.isAuthenticated() && route.data && this.userService.isEntitled(route.data['roles'])) === false ) {
        this.router.navigate(['/home']);
        return false;
      }

      return true;
  }

  canActivateChild(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
      if (!this.userService.isAuthenticated()) {
        this.router.navigate(['/home']);
        return false;
      }

      if ( !!(this.userService.isAuthenticated() && route.data && this.userService.isEntitled(route.data['roles'])) === false ) {
        this.router.navigate(['/home']);
        return false;
      }

      return true;
  }

  canLoad(
    route: Route,
    segments: UrlSegment[]): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
      if (!this.userService.isAuthenticated()) {
        this.router.navigate(['/home']);
        return false;
      }

      if ( !!(this.userService.isAuthenticated() && route.data && this.userService.isEntitled(route.data['roles'])) === false ) {
        this.router.navigate(['/home']);
        return false;
      }

      return true;

      // return !!(this.userService.isAuthenticated() && route.data && this.userService.isEntitled(route.data['roles']));
  }
}
