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

        let loginData: any = localStorage.getItem('loginData');
        loginData = JSON.parse(loginData);

        if (loginData) {

            if (this.userService.isAuthenticated() && !this.userService.isCompanyCreated()) {
                this.router.navigateByUrl("/company/profile");
                return false;
            }

            if (this.userService.isAuthenticated() && loginData?.companyID > 0 && (this.userService.isPaymentDone())) {
                this.router.navigateByUrl("/company/paymentPlan");
                return false;
            }

            if (!this.userService.isAuthenticated()) {
                return false;
            }

            if (!!(this.userService.isAuthenticated() && route.data && this.userService.isEntitled(route.data['roles'])) === false) {
                return false;
            }
        }


        return true;
    }
}
