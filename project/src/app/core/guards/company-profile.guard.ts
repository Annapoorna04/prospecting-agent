import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlSegment, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { UserService } from '../../shared/services/user.service';
import { MessageService } from 'primeng/api';

@Injectable({
  providedIn: 'root'
})
export class CompanyProfileGuard implements CanActivate {

  constructor(private userService: UserService, private router: Router) { }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
      if (typeof window !== "undefined") {
    let loginData: any = localStorage.getItem('loginData');
    loginData = JSON.parse(loginData);

     if (loginData?.companyID > 0 && (this.userService.isPaymentDone())) {
      this.router.navigateByUrl("/company/payment-Plan");
      return false;
    }
  }
    return true;
    
  }
}
