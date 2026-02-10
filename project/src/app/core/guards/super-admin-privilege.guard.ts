import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { SuperAdminPrivilegeService } from '../../features/superadmin/services/super-admin-privilege.service';
import { MessageService } from 'primeng/api';

/**
 * Route guard to protect SuperAdmin routes based on user privileges
 * 
 * Usage in routes:
 * {
 *   path: 'company',
 *   component: SuperAdminCompanyComponent,
 *   canActivate: [SuperAdminPrivilegeGuard],
 *   data: {
 *     requiredFeature: 'Companies Management',
 *     requiredActivity: 'View'  // Optional, defaults to checking feature access
 *   }
 * }
 */
@Injectable({
  providedIn: 'root'
})
export class SuperAdminPrivilegeGuard implements CanActivate {

  constructor(
    private privilegeService: SuperAdminPrivilegeService,
    private router: Router,
    private toastService: MessageService
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    
    const requiredFeature = route.data?.['requiredFeature'];
    const requiredActivity = route.data?.['requiredActivity'];
    
    // If no privilege requirement specified, allow access
    if (!requiredFeature) {
      return true;
    }
    
    // Check privilege
    const hasAccess = requiredActivity
      ? this.privilegeService.hasPrivilege(requiredFeature, requiredActivity)
      : this.privilegeService.hasFeatureAccess(requiredFeature);
    
    if (!hasAccess) {
      this.toastService.add({
        severity: 'error',
        summary: 'Access Denied',
        detail: `You do not have permission to access this page.`,
        life: 5000
      });
      
      // Redirect to dashboard
      return this.router.createUrlTree(['/superAdmin/dashboard']);
    }
    
    return true;
  }
}

