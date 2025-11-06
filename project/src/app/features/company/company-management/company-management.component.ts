import { Component, OnInit } from '@angular/core';
import { CompanyService } from '../services/company.service';

@Component({
  selector: 'hb-company-management',
  templateUrl: './company-management.component.html',
  styleUrl: './company-management.component.scss'
})
export class CompanyManagementComponent implements OnInit {
  activeTab: string = 'company-profile';
  
  // Cached privilege checks - evaluated once to avoid repeated localStorage reads
  hasAccessBilling: boolean = false;
  hasAccessRoleManagement: boolean = false;
  hasAccessUserManagement: boolean = false;
  hasAccessCompanyProfile: boolean = false;

  constructor(public companyService: CompanyService) {}

  ngOnInit() {
    // Cache all privilege checks once during init
    this.hasAccessBilling = !this.companyService.getRoleManagementPrivilege(6, 'No Access');
    this.hasAccessRoleManagement = this.companyService.getRoleManagementPrivilege(3, 'Update');
    this.hasAccessUserManagement = !this.companyService.getRoleManagementPrivilege(3, 'No Access');
    this.hasAccessCompanyProfile = !this.companyService.getRoleManagementPrivilege(7, 'No Access');
    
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

  // Role-based access control methods - now using cached values
  canAccessBilling(): boolean {
    return this.hasAccessBilling;
  }

  canAccessRoleManagement(): boolean {
    return this.hasAccessRoleManagement;
  }

  canAccessUserManagement(): boolean {
    return this.hasAccessUserManagement;
  }

  canAccessCompanyProfile(): boolean {
    return this.hasAccessCompanyProfile;
  }

  // Check if user has access to any tab
  hasAnyAccess(): boolean {
    return this.canAccessBilling() || 
           this.canAccessRoleManagement() || 
           this.canAccessUserManagement() || 
           this.canAccessCompanyProfile();
  }
}
