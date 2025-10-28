import { Component, OnInit } from '@angular/core';
import { CompanyService } from '../services/company.service';

@Component({
  selector: 'hb-company-management',
  templateUrl: './company-management.component.html',
  styleUrl: './company-management.component.scss'
})
export class CompanyManagementComponent implements OnInit {
  activeTab: string = 'company-profile';
  latestUserRoles: string[] = [];
  loginData: any;

  constructor(public companyService: CompanyService) {
    if (typeof window !== 'undefined') {
      const data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
      }
    }
  }

  ngOnInit() {
    this.loadLatestUserRoles();
    this.setDefaultActiveTab();
  }

  setActiveTab(tab: string) {
    // Only set the tab if user has access to it
    if (this.canAccessTab(tab)) {
      this.activeTab = tab;
    }
  }

  isActiveTab(tab: string): boolean {
    return this.activeTab === tab;
  }

  // Check if user can access a specific tab
  canAccessTab(tab: string): boolean {
    switch (tab) {
      case 'billing':
        return this.canAccessBilling();
      case 'role-management':
        return this.canAccessRoleManagement();
      case 'user-management':
        return this.canAccessUserManagement();
      case 'company-profile':
        return this.canAccessCompanyProfile();
      default:
        return false;
    }
  }

  // Set default active tab to the first accessible tab
  setDefaultActiveTab() {
    if (this.canAccessCompanyProfile()) {
      this.activeTab = 'company-profile';
    } else if (this.canAccessBilling()) {
      this.activeTab = 'billing';
    } else if (this.canAccessUserManagement()) {
      this.activeTab = 'user-management';
    } else if (this.canAccessRoleManagement()) {
      this.activeTab = 'role-management';
    }
  }

  // Role-based access control methods
  canAccessBilling(): boolean {
    return !this.companyService.getRoleManagementPrivilege(6, 'No Access');
  }

  canAccessRoleManagement(): boolean {
    if (this.latestUserRoles && this.latestUserRoles.length > 0) {
      return this.latestUserRoles.some(role => 
        role.toUpperCase() === 'COMPANY ADMIN' || 
        role.toUpperCase() === 'COMPANY_ADMIN'
      );
    }
    
    if (typeof window !== 'undefined') {
      const loginData = localStorage.getItem('loginData');
      if (loginData) {
        const userData = JSON.parse(loginData);
        return userData?.userType[0] === 'COMPANY_ADMIN';
      }
    }
    return false;
  }

  canAccessUserManagement(): boolean {
    return !this.companyService.getRoleManagementPrivilege(3, 'No Access');
  }

  canAccessCompanyProfile(): boolean {
    return !this.companyService.getRoleManagementPrivilege(7, 'No Access');
  }

  // Check if user has access to any tab
  hasAnyAccess(): boolean {
    return this.canAccessBilling() || 
           this.canAccessRoleManagement() || 
           this.canAccessUserManagement() || 
           this.canAccessCompanyProfile();
  }
  loadLatestUserRoles() {
    if (this.loginData?.userID) {
      this.companyService.getCompanyUser(this.loginData.userID).subscribe({
        next: (response: any) => {
          if (response.success && response.data?.userRoles) {
            this.latestUserRoles = response.data.userRoles;
            setTimeout(() => {
              this.setDefaultActiveTab();
            }, 100);
          }
        },
        error: (err) => {
        }
      });
    }
  }
}
