import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { UserService } from '../../shared/services/user.service';
import { isPlatformBrowser } from '@angular/common';
@Injectable({
    providedIn: 'root'
})
export class HomeGuard implements CanActivate {
    constructor(
        private userService: UserService,
        private router: Router,
        @Inject(PLATFORM_ID) private platformId: Object
    ) { }
    canActivate(
        route: ActivatedRouteSnapshot,
        state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
            if (isPlatformBrowser(this.platformId)) {
        let loginData: any = sessionStorage.getItem('auth-token');
        if (!loginData) {
            // Store the current URL for redirect after login BEFORE clearing session
            sessionStorage.setItem('redirectAfterLogin', state.url);
            this.userService.clearLoginUser();
            this.router.navigateByUrl("/home");
                return false;
        }
    }
        return true;
    }
}