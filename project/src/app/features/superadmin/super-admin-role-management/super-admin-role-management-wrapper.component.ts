import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { MessageService } from 'primeng/api';
import { SuperAdminPrivilegeService } from '../services/super-admin-privilege.service';

@Component({
  selector: 'hb-super-admin-role-management-wrapper',
  templateUrl: './super-admin-role-management-wrapper.component.html',
  styleUrl: './super-admin-role-management-wrapper.component.scss'
})
export class SuperAdminRoleManagementWrapperComponent implements OnInit {
  activeTab: string = 'user-management';

  // Cached privilege checks
  canViewUserManagement: boolean = false;
  canViewRoleManagement: boolean = false;

  constructor(
    private privilegeService: SuperAdminPrivilegeService,
    private toastService: MessageService,
    private route: ActivatedRoute,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit() {
    // Initialize privilege checks
    this.initializePrivileges();
    
    // Check for tab query parameter from route
    this.route.queryParams.subscribe(params => {
      const tabParam = params['tab'];
      if (tabParam && (tabParam === 'user-management' || tabParam === 'role-management')) {
        // Only set tab if user has access to it
        if (this.canAccessTab(tabParam)) {
          this.activeTab = tabParam;
        } else {
          // If user doesn't have access to requested tab, set default
          this.setDefaultActiveTab();
        }
      } else {
        // No query parameter, set default active tab based on available access
        this.setDefaultActiveTab();
      }
    });
  }

  /**
   * Initialize privilege checks for User Management and Role Management
   */
  private initializePrivileges() {
    this.canViewUserManagement = this.privilegeService.hasFeatureAccess('User Management');
    this.canViewRoleManagement = this.privilegeService.hasFeatureAccess('Role Management');
  }

  /**
   * Set default active tab to the first accessible tab
   */
  private setDefaultActiveTab() {
    if (this.canViewUserManagement) {
      this.activeTab = 'user-management';
    } else if (this.canViewRoleManagement) {
      this.activeTab = 'role-management';
    } else {
      // If user has no access to either tab, default to user-management (will show access denied)
      this.activeTab = 'user-management';
    }
  }

  setActiveTab(tab: string) {
    // Only set the tab if user has access to it
    if (this.canAccessTab(tab)) {
      this.activeTab = tab;
      // Update URL query parameter without reloading
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { tab: tab },
        queryParamsHandling: 'merge'
      });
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

  /**
   * Check if user can access a specific tab
   */
  canAccessTab(tab: string): boolean {
    switch (tab) {
      case 'user-management':
        return this.canViewUserManagement;
      case 'role-management':
        return this.canViewRoleManagement;
      default:
        return false;
    }
  }

  /**
   * Check if user has access to any tab
   */
  hasAnyAccess(): boolean {
    return this.canViewUserManagement || this.canViewRoleManagement;
  }
  onBack() {
    window.history.back();
  }
}


