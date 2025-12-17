import { Component, OnInit, ViewChild } from '@angular/core';
import { CompanyService } from '../services/company.service';
import { environment } from '../../../../environments/environment';
import { MessageService } from 'primeng/api';
import { UserService } from '../../../shared/services/user.service';
import { ViewCompanyProfileComponent } from '../view-company-profile/view-company-profile.component';

@Component({
  selector: 'hb-company-management',
  templateUrl: './company-management.component.html',
  styleUrl: './company-management.component.scss'
})
export class CompanyManagementComponent implements OnInit {
  activeTab: string = 'company-profile';
  @ViewChild('viewCompanyProfile') viewCompanyProfileComponent!: ViewCompanyProfileComponent;

  // Cached privilege checks - evaluated once to avoid repeated localStorage reads
  hasAccessBilling: boolean = false;
  hasAccessRoleManagement: boolean = false;
  hasAccessUserManagement: boolean = false;
  hasAccessCompanyProfile: boolean = false;
  hasAccessAppsIntegration: boolean = false;

  constructor(
    public companyService: CompanyService,
    private toastService: MessageService,
    private userService: UserService
  ) { }

  ngOnInit() {
    // Cache all privilege checks once during init
    this.hasAccessBilling = !this.companyService.getRoleManagementPrivilege(6, 'No Access');
    this.hasAccessRoleManagement = this.companyService.getRoleManagementPrivilege(3, 'Update');
    // Check for View/Update/Update-Delete privilege AND ensure user doesn't have "No Access"
    // This ensures user actually has proper access, not just absence of "No Access"
    const hasNoAccess = this.companyService.getRoleManagementPrivilege(3, 'No Access');
    const hasViewAccess = this.companyService.getRoleManagementPrivilege(3, 'View');
    const hasUpdateAccess = this.companyService.getRoleManagementPrivilege(3, 'Update');
    const hasUpdateDeleteAccess = this.companyService.getRoleManagementPrivilege(3, 'Update/Delete');
    this.hasAccessUserManagement = !hasNoAccess && (hasViewAccess || hasUpdateAccess || hasUpdateDeleteAccess);
    this.hasAccessCompanyProfile = !this.companyService.getRoleManagementPrivilege(7, 'No Access');
    

    const loginData = this.userService.getLoginData() as any;
    const appIntegration = loginData?.appIntegration ?? false;
    
    this.hasAccessAppsIntegration = !!environment.featureFlags?.twowaysyncupcalendar && 
                                     this.companyService.hasUserManagementUpdateAndActivateDeactivate() &&
                                     appIntegration === true;

    this.setDefaultActiveTab();
  }

  setActiveTab(tab: string) {
    // Only set the tab if user has access to it
    if (this.canAccessTab(tab)) {
      this.activeTab = tab;
    } else {
      // Show error message if user tries to access a tab they don't have permission for
      this.toastService.add({
        severity: 'error',
        summary: 'Access Denied',
        detail: 'You do not have permission to access this feature. Please contact your administrator.',
        life: 3000
      });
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
      case 'apps-integration':
        return this.canAccessAppsIntegration();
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
    } else if (this.canAccessAppsIntegration()) {
      this.activeTab = 'apps-integration';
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

  canAccessAppsIntegration(): boolean {
    return this.hasAccessAppsIntegration;
  }

  // Check if user has access to any tab
  hasAnyAccess(): boolean {
    return this.canAccessBilling() ||
      this.canAccessRoleManagement() ||
      this.canAccessUserManagement() ||
      this.canAccessCompanyProfile() ||
      this.canAccessAppsIntegration();
  }

  onSaveCompanyProfile() {
    if (this.viewCompanyProfileComponent) {
      this.viewCompanyProfileComponent.onSave();
    }
  }

  isSaveButtonDisabled(): boolean {
    if (this.viewCompanyProfileComponent) {
      return this.viewCompanyProfileComponent.disableSaveButton();
    }
    return true;
  }

  isSaveButtonEnabled(): boolean {
    return !this.isSaveButtonDisabled();
  }
}
