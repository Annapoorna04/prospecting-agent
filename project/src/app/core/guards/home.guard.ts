import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlSegment, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { UserService } from '../../shared/services/user.service';
import { MessageService } from 'primeng/api';
@Injectable({
    providedIn: 'root'
})
export class HomeGuard implements CanActivate {
    constructor(private userService: UserService, private router: Router) { }
    canActivate(
        route: ActivatedRouteSnapshot,
        state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
            if (typeof window !== "undefined") {
        let loginData: any = sessionStorage.getItem('auth-token');
        if (!loginData) {
                this.router.navigateByUrl("/404");
                this.userService.clearLoginUser();
                return false;
        }
    }
        return true;
    }
}