import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class Prevent404Guard implements CanActivate {
  constructor(private router: Router) { }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    
    // If we're in post-login navigation flow, redirect immediately
    const postLoginNavigation = sessionStorage.getItem('postLoginNavigation');
    if (postLoginNavigation === 'true') {
      const redirectUrl = sessionStorage.getItem('redirectLink');
      if (redirectUrl) {
        sessionStorage.removeItem('postLoginNavigation');
        sessionStorage.removeItem('redirectLink');
        return this.router.createUrlTree([redirectUrl]);
      }
      // If no redirect URL, go to candidate dashboard
      sessionStorage.removeItem('postLoginNavigation');
      return this.router.createUrlTree(['/jobseeker/candidate-dashboard']);
    }
    
    return true;
  }
}
