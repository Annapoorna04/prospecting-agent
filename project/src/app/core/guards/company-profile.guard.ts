import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { UserService } from '../../shared/services/user.service';

@Injectable({
  providedIn: 'root'
})
export class CompanyProfileGuard implements CanActivate {
  loginData: any;
  constructor(private userService: UserService, private router: Router) { }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
      if (typeof window !== "undefined") {
    let storageLoginData: any = localStorage.getItem('loginData');
    this.loginData = JSON.parse(storageLoginData);

     if (this.loginData?.companyID > 0 && (this.userService.isPaymentDone())) {
      this.router.navigateByUrl("/company/payment-Plan");
      return false;
    }
  }
    return true;
    
  }
  canLoad( route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    // canLoad is not used in this guard but can be implemented if needed
    // This method is typically used for lazy loading modules
    // For now, we will just return true to allow loading
    if (this.loginData?.companyID > 0 && (this.userService.isPaymentDone())) {
      return false;
    }
    return true;
  }
}
