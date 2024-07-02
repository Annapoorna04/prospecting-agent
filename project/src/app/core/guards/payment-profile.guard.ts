import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlSegment, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { UserService } from '../../shared/services/user.service';
import { MessageService } from 'primeng/api';

@Injectable({
  providedIn: 'root'
})
export class PaymentProfileGuard implements CanActivate {

  constructor(private userService: UserService, private router: Router) { }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
      if (typeof window !== "undefined") {
    let loginData: any = localStorage.getItem('loginData');
    if(loginData)
    loginData = JSON.parse(loginData);

    if (!this.userService.isCompanyCreated()) {
    //   this.router.navigateByUrl("/company/profile");
      return false;
    }
  }
    return true;
  }

}
