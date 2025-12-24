import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { FormGroup, FormBuilder } from '@angular/forms';
import { MessageService, ConfirmationService } from 'primeng/api';
import { Subscription, debounceTime, catchError, throwError } from 'rxjs';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { SuperAdminServiceService } from '../super-admin-service.service';
import { SuperAdminPrivilegeService } from '../services/super-admin-privilege.service';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'hb-super-admin-user-management',
  templateUrl: './super-admin-user-management.component.html',
  styleUrl: './super-admin-user-management.component.scss'
})
export class SuperAdminUserManagementComponent implements OnInit, OnDestroy {

  loginData: any = localStorage.getItem('loginData')

  searchForm: FormGroup = new FormGroup({})
  obs: Subscription = new Subscription;

  // Privilege checks for User Management feature
  canViewUserManagement: boolean = false;
  canUpdateUserManagement: boolean = false;
  canDeleteUserManagement: boolean = false;

  constructor(
    public superAdminService: SuperAdminServiceService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private fb: FormBuilder,
    private confirmationService: ConfirmationService,
    private userService: UserService,
    private privilegeService: SuperAdminPrivilegeService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if (this.loginData)
      this.loginData = JSON.parse(this.loginData);
  }

  users: any[] = []
  totalRecord: any = null
  currentPage: any = 1
  rowPerpage: any = 10
  totalPages: number = 1

  allFeatures: any[] = []
  featureOptions: any[] = [] // For filter dropdown
  selectedFeatureActivities: { [key: number | string]: any[] } = {}; // Store selected feature-activities for pending users
  roleTemplates: any[] = [] // Available role templates from Role Management
  selectedUserRole: { [key: number]: any } = {}; // Store selected role for each user
  selectedInviteRoleId: number | null = null; // Store selected role for new user invite

  actionOptions = [
    { label: 'All', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' },
    { label: 'Rejected', value: 'reject' },
    { label: 'Pending', value: 'pending' },
    { label: 'Deleted', value: 'deleted' }
  ];

  editUserModal: boolean = false;
  editUser: any | null = null;
  userData: any;
  originalIsActive: boolean | null = null; // Store original isActive value when opening modal
  showRoleError = false;
  selectedRoleId: number | null = null; // For Access Level dropdown in edit modal
  showAddUserDialog: boolean = false;
  showFeatureActivityDialog: boolean = false;
  currentUserForFeatureActivity: any = null;
  currentUserIndex: number = -1;
  private usersSubscription: Subscription | null = null;
  private isLoadingUsers = false;

  ngOnInit() {
    // Initialize privilege checks
    this.initializePrivileges();

    this.searchForm = this.fb.group({
      searchStr: [null],
      accessLevel: [null],
      action: [null],
    })

    if (isPlatformBrowser(this.platformId)) {
      const searchForm = localStorage.getItem("superadmin-users-filter");
      if (searchForm) {
        // Set values without emitting events to prevent triggering valueChanges
        this.searchForm.patchValue(JSON.parse(searchForm), { emitEvent: false });
      }
    }

    this.loadFeatures();
    this.loadRoleTemplates();

    // Set up search debounce AFTER form initialization to avoid initial trigger
    this.obs = this.searchForm.controls['searchStr'].valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        this.getSuperAdminUsers()
      });

    // Load users after form is set up
    setTimeout(() => {
      this.getSuperAdminUsers();
    }, 0);
  }

  /**
   * Initialize privilege checks for User Management feature
   */
  private initializePrivileges() {
    this.canViewUserManagement = this.privilegeService.hasFeatureAccess('User Management');
    this.canUpdateUserManagement = this.privilegeService.hasPrivilege('User Management', 'Update');
    this.canDeleteUserManagement = this.privilegeService.hasPrivilege('User Management', 'Update/Delete');
  }
  
  // Reload role templates when needed (call this when switching to User Management tab)
  refreshRoleTemplates() {
    this.loadRoleTemplates();
  }

  ngOnDestroy() {
    if (this.obs) {
      this.obs.unsubscribe();
    }
    if (this.usersSubscription) {
      this.usersSubscription.unsubscribe();
    }
  }

  loadFeatures() {
    this.superAdminService.getallsuperadminfeaturesActivity().subscribe({
      next: (res: any) => {
        if (res.success && res.data && Array.isArray(res.data)) {
          this.allFeatures = res.data;
          // Create filter options from feature names
          const featureNames = res.data.map((f: any) => f.superAdminFeatureName);
          this.featureOptions = [
            { featureName: 'All' },
            ...featureNames.map((name: string) => ({ featureName: name }))
          ];
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Error - Features Fetch',
            detail: res?.message || 'Failed to load features. Please contact support.'
          });
          this.allFeatures = [];
          this.featureOptions = [{ featureName: 'All' }];
        }
      }, error: (err: any) => {
        const errorMessage = this.userService.getErrorMassage() || 
          (err?.error?.message || 'Failed to load features. This is a backend issue - please contact support.');
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Features Fetch',
          detail: errorMessage,
          life: 5000
        });
        this.allFeatures = [];
        this.featureOptions = [{ featureName: 'All' }];
      }
    })
  }

  getSuperAdminUsers() {
    // Reload role templates to get latest from Role Management
    this.loadRoleTemplates();
    
    if (!this.searchForm) {
      return;
    }

    // Prevent multiple simultaneous calls
    if (this.isLoadingUsers) {
      return;
    }

    // Unsubscribe from previous call if still pending
    if (this.usersSubscription) {
      this.usersSubscription.unsubscribe();
      this.usersSubscription = null;
    }

    this.isLoadingUsers = true;
    this.loadingService.showLoading();

    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("superadmin-users-filter", JSON.stringify(this.searchForm.value));
    }

    const formValue = this.searchForm.value || {};
    const formObject = {
      searchStr: formValue.searchStr?.trim() || null,
      accessLevel: formValue.accessLevel?.featureName === 'All' ? null : formValue.accessLevel?.featureName || null,
      action: formValue.action?.value === 'all' ? null : formValue.action?.value || null,
      pageOffSet: this.currentPage,
      pageSize: this.rowPerpage,
    };

    this.usersSubscription = this.superAdminService.getsuperadminusersbyfilter(formObject)
      .pipe(
        // Removed retry logic to prevent multiple calls
        // If retry is needed, it should only retry on network errors, not HTTP errors
        catchError((error) => {
          this.isLoadingUsers = false;
          this.loadingService.hideLoading();
          const errorMessage = sessionStorage.getItem('errorMassage') || 
            (error?.error?.message || 'Error loading user list.');
          this.toastService.add({
            severity: 'error',
            detail: errorMessage,
            summary: 'User list',
            life: 3000
          });
          return throwError(() => error);
        })
      )
      .subscribe({
        next: (response: any) => {
          this.isLoadingUsers = false;
          
          if (response && response.success === false) {
            this.loadingService.hideLoading();
            const errorMessage = response.message || 'User does not have access';
            this.toastService.add({
              severity: 'error',
              detail: errorMessage,
              summary: 'Access Denied',
              life: 3000
            });
            this.users = [];
            this.totalRecord = 0;
            this.totalPages = 0;
            this.clearSelectedFeatureActivities();
            return;
          }

          this.users = (response?.data?.companyUsers || []).map((user: any) => ({
            ...user,
            accessLevel: this.getAccessLevelForSorting(user),
            status: this.getStatusForSorting(user),
            featureActivities: this.getUserFeatureActivities(user)
          }));
          this.totalRecord = response?.data?.totalRecords || 0;
          this.totalPages = Math.ceil(this.totalRecord / this.rowPerpage);
          this.loadingService.hideLoading();

          this.clearSelectedFeatureActivities();
          
          // Update role assignments in localStorage based on actual user data
          this.updateRoleAssignmentsFromUsers();
        },
        error: (error) => {
          this.isLoadingUsers = false;
          this.loadingService.hideLoading();
        }
      });
  }

  private getAccessLevelForSorting(user: any): string {
    // Get role name from companyUserRoles or roleName field
    if (user?.companyUserRoles && user.companyUserRoles.length > 0) {
      // Extract role name from companyUserRoles (format: "Feature - Activity" or role name)
      const roleNames = user.companyUserRoles
        .map((r: any) => {
          // If it's a role name format, extract it
          if (r.companyRoleName) {
            // Check if it's in format "Feature - Activity" or actual role name
            if (r.companyRoleName.includes(' - ')) {
              // It's a feature-activity, not a role name
              return null;
            }
            return r.companyRoleName;
          }
          return r.superAdminRoleName || null;
        })
        .filter((name: string | null) => name !== null);
      
      if (roleNames.length > 0) {
        return roleNames.join(', ');
      }
    }
    
    // Fallback to roleName field or show "No Role"
    return user?.roleName || 'No Role';
  }

  loadRoleTemplates() {
    // Load role templates from backend API (shared across all SuperAdmin users)
    this.superAdminService.getallsuperadminrolesandprivilege().subscribe({
      next: (res: any) => {
        if (res?.success && res?.data) {
          this.roleTemplates = Array.isArray(res.data) ? res.data : [];
        } else {
          this.roleTemplates = [];
        }
      },
      error: (err: any) => {
        this.roleTemplates = [];
      }
    });
  }

  getUserRoleName(user: any): string {
    // First, check if user has a role template assigned (from our client-side selection)
    if (this.selectedUserRole[user.userID]) {
      return this.selectedUserRole[user.userID].superAdminRoleName;
    }
    
    // Priority 1: Check for superAdminRoleName directly on the user object (from backend)
    // This is the primary source - backend returns this field when role is assigned
    if (user?.superAdminRoleName) {
      return user.superAdminRoleName;
    }
    
    // Priority 2: Check if user has companyUserRoles with superAdminRoleName
    if (user?.companyUserRoles && user.companyUserRoles.length > 0) {
      // Look for superAdminRoleName first (from Role Management)
      const superAdminRole = user.companyUserRoles
        .map((r: any) => r.superAdminRoleName)
        .find((name: string) => name && !name.includes(' - '));
      
      if (superAdminRole) {
        return superAdminRole;
      }
      
      // Fallback to companyRoleName if superAdminRoleName not found (but exclude feature-activity strings)
      const companyRole = user.companyUserRoles
        .map((r: any) => r.companyRoleName)
        .find((name: string) => name && !name.includes(' - '));
      
      if (companyRole) {
        // Try to match with role template
        const matchingTemplate = this.roleTemplates.find(
          (template: any) => template.superAdminRoleName === companyRole || 
                           template.superAdminRoleName?.replace(/\s+/g, '_').toUpperCase() === companyRole?.toUpperCase()
        );
        if (matchingTemplate) {
          return matchingTemplate.superAdminRoleName;
        }
        return companyRole;
      }
    }
    
    // Note: roleName field is always "SUPER_ADMIN" and should not be used for display
    // It's a system-level role identifier, not the actual role from Role Management
    
    return 'No Role';
  }

  onRoleTemplateChange(userID: number, roleTemplate: any, user: any, index: number) {
    if (!roleTemplate || !roleTemplate.superAdminRoleID) {
      this.selectedUserRole[userID] = null;
      return;
    }

    this.selectedUserRole[userID] = roleTemplate;
    
    // Auto-apply role for pending users (store for approval)
    if (!user.isApproved && !user.isRejected) {
      this.toastService.add({
        severity: 'success',
        summary: 'Role Selected',
        detail: `Role "${roleTemplate.superAdminRoleName}" selected. Click Approve to apply.`,
        life: 2000
      });
    } else {
      // For approved users, apply immediately
      this.assignRoleToUser(user, index);
    }
  }

  // Helper method to extract featureActivities from role template
  private extractFeatureActivitiesFromRole(roleTemplate: any): any[] {
    const featureActivities: any[] = [];
    if (roleTemplate.featuresActivities && Array.isArray(roleTemplate.featuresActivities)) {
      roleTemplate.featuresActivities.forEach((featurePrivilege: any) => {
        const featureName = featurePrivilege.superAdminFeatureName;
        
        // Method 1: Use selectedFeature array (activity IDs) and map to activity names
        if (featurePrivilege.selectedFeature && Array.isArray(featurePrivilege.selectedFeature) && featurePrivilege.selectedFeature.length > 0) {
          // Get the feature data to map activity IDs to names
          const featureData = this.allFeatures.find((f: any) => f.superAdminFeatureId === featurePrivilege.superAdminFeatureId);
          if (featureData && featureData.featuresActivities) {
            featurePrivilege.selectedFeature.forEach((activityId: number) => {
              const activity = featureData.featuresActivities.find((a: any) => a.superAdminActivityId === activityId);
              if (activity && activity.superAdminActivityName && activity.superAdminActivityName !== 'No Access') {
                featureActivities.push({
                  featureName: featureName,
                  activity: activity.superAdminActivityName
                });
              }
            });
          }
        }
        // Method 2: Fallback to features array if selectedFeature is not available
        else if (featurePrivilege.features && Array.isArray(featurePrivilege.features)) {
          featurePrivilege.features.forEach((activity: any) => {
            if (activity.superAdminActivityName && activity.superAdminActivityName !== 'No Access') {
              featureActivities.push({
                featureName: featureName,
                activity: activity.superAdminActivityName
              });
            }
          });
        }
      });
    }
    return featureActivities;
  }

  assignRoleToUser(user: any, index: number) {
    const roleTemplate = this.selectedUserRole[user.userID];
    if (!roleTemplate || !roleTemplate.superAdminRoleID) {
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please select a role template to assign.'
      });
      return;
    }

    // Extract featureActivities from the role template
    const featureActivities = this.extractFeatureActivitiesFromRole(roleTemplate);

    // Store user-role assignment in localStorage
    this.saveUserRoleAssignment(user.userID, roleTemplate.superAdminRoleID);

    // If user is pending, store for approval
    if (!user.isApproved && !user.isRejected) {
      this.toastService.add({
        severity: 'success',
        summary: 'Role Assigned',
        detail: `Role "${roleTemplate.superAdminRoleName}" assigned. Click Approve to apply permissions.`
      });
      return;
    }

    // For approved users, apply immediately using updatesuperadminuser API
    this.loadingService.showLoading();
    const payload = {
      userID: user.userID,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      featureActivities: featureActivities,
      updatedBy: this.loginData.email,
      superAdminRoleIDs: [roleTemplate.superAdminRoleID],
      isPrivilegeModified: true
    };

    this.superAdminService.updatesuperadminuser(payload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        if (res.success || res?.statusCode === 200) {
          // Optimistically update the user object with the new role
          const userIndex = this.users.findIndex((u: any) => u.userID === user.userID);
          if (userIndex !== -1) {
            // Update superAdminRoleName directly on user object (matches backend response structure)
            this.users[userIndex].superAdminRoleID = roleTemplate.superAdminRoleID;
            this.users[userIndex].superAdminRoleName = roleTemplate.superAdminRoleName;
            // Note: roleName will remain "SUPER_ADMIN" - we use superAdminRoleName for display
          }
          
          this.toastService.add({
            severity: 'success',
            summary: 'Success - Role Assignment',
            detail: `Role "${roleTemplate.superAdminRoleName}" assigned successfully!`
          });
          this.selectedUserRole[user.userID] = null;
          this.getSuperAdminUsers();
          
          // Trigger event to refresh role count in Role Management
          window.dispatchEvent(new CustomEvent('role-assignment-updated'));
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Error - Role Assignment',
            detail: res.message || 'Failed to assign role.'
          });
        }
      },
      error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Role Assignment',
          detail: this.userService.getErrorMassage()
        });
      }
    });
  }

  saveUserRoleAssignment(userID: number, roleID: number) {
    // Load existing assignments
    const stored = localStorage.getItem('superadmin-user-role-assignments');
    let assignments: { [key: number]: number } = {};
    
    if (stored) {
      try {
        assignments = JSON.parse(stored);
      } catch (e) {
        assignments = {};
      }
    }
    
    // Update assignment
    assignments[userID] = roleID;
    
    // Save back to localStorage
    localStorage.setItem('superadmin-user-role-assignments', JSON.stringify(assignments));
  }

  updateRoleAssignmentsFromUsers() {
    // Update role assignments based on actual user data
    const stored = localStorage.getItem('superadmin-user-role-assignments');
    let assignments: { [key: number]: number } = {};
    
    if (stored) {
      try {
        assignments = JSON.parse(stored);
      } catch (e) {
        assignments = {};
      }
    }
    
    // For each user, try to match their role with a role template
    this.users.forEach((user: any) => {
      if (user.isApproved && !user.isDeleted && !user.isRejected) {
        // Get user's role name
        const userRoleName = this.getUserRoleName(user);
        
        if (userRoleName && userRoleName !== 'No Role') {
          // Find matching role template
          const matchingTemplate = this.roleTemplates.find((template: any) => {
            const templateName = template.superAdminRoleName;
            // Match exact name or normalized versions
            return templateName === userRoleName ||
                   templateName?.replace(/\s+/g, '_').toUpperCase() === userRoleName.replace(/\s+/g, '_').toUpperCase() ||
                   templateName?.replace(/_/g, ' ').toUpperCase() === userRoleName.replace(/_/g, ' ').toUpperCase();
          });
          
          if (matchingTemplate) {
            assignments[user.userID] = matchingTemplate.superAdminRoleID;
          }
        }
      }
    });
    
    // Save updated assignments
    localStorage.setItem('superadmin-user-role-assignments', JSON.stringify(assignments));
  }

  private getStatusForSorting(user: any): string {
    if (user.isDeleted) return 'Deleted';
    if (user.isRejected) return 'Rejected';
    if (!user.isApproved) return 'Pending Review';
    return user.isActive ? 'Active' : 'Inactive';
  }

  clearSelectedFeatureActivities() {
    this.selectedFeatureActivities = {};
  }

  needsFeatureActivitySelection(user: any): boolean {
    return !user?.isApproved && 
           !user?.isRejected && 
           !user?.isDeleted && 
           (user?.invitationStatus === 'InvitationSent' || user?.invitationStatus === 'Pending Review') &&
           (!user?.companyUserRoles || user?.companyUserRoles.length === 0);
  }

  canApproveUser(user: any): boolean {
    if (this.needsFeatureActivitySelection(user)) {
      // Check if a role is selected from Role Management
      return this.selectedUserRole[user.userID] && this.selectedUserRole[user.userID].superAdminRoleID;
    }
    return true;
  }

  onFeatureActivitySelectionChange(userId: number, featureActivities: any[]) {
    if (featureActivities && featureActivities.length > 0) {
      this.selectedFeatureActivities[userId] = featureActivities;
    } else {
      delete this.selectedFeatureActivities[userId];
    }
  }

  getUserFeatureActivities(user: any): any[] {
    if (user?.companyUserRoles && user.companyUserRoles.length > 0) {
      return user.companyUserRoles.map((r: any) => {
        const roleName = r.companyRoleName || r.superAdminRoleName || '';
        // Parse "Feature - Activity" format
        const parts = roleName.split(' - ');
        if (parts.length === 2) {
          return {
            featureName: parts[0].trim(),
            activity: parts[1].trim()
          };
        }
        return { featureName: roleName, activity: '' };
      });
    }
    return [];
  }

  approveUser(index: number) {
    const user = this.users[index];
    
    // Check if role template is selected (for pending users)
    if (this.needsFeatureActivitySelection(user)) {
      if (!this.selectedUserRole[user.userID] || !this.selectedUserRole[user.userID].superAdminRoleID) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Role Required',
          detail: 'Please select a role from Role Management before approving the user.',
          life: 3000
        });
        return;
      }
    }

    this.confirmationService.confirm({
      message: 'Are you sure you want to approve this user?',
      header: 'Confirmation',
      accept: () => {
        this.loadingService.showLoading();
        
        // Check if role template is selected
        if (!this.selectedUserRole[user.userID] || !this.selectedUserRole[user.userID].superAdminRoleID) {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Validation Error',
            detail: 'Please assign a role from Role Management before approving the user.',
            life: 3000
          });
          return;
        }

        const roleTemplate = this.selectedUserRole[user.userID];
        
        // Extract featureActivities from the role template
        const featureActivities = this.extractFeatureActivitiesFromRole(roleTemplate);
        
        // First update user with role assignment
        const updatePayload = {
          userID: user.userID,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          featureActivities: featureActivities,
          updatedBy: this.loginData.email,
          superAdminRoleIDs: [roleTemplate.superAdminRoleID],
          isPrivilegeModified: true
        };

        this.superAdminService.updatesuperadminuser(updatePayload).subscribe({
          next: (updateRes: any) => {
            if (updateRes.success || updateRes?.statusCode === 200) {
              // After successful role assignment, approve the user
              const approvePayload = {
                userID: user.userID,
                email: user.email,
                action: 'approve',
                modifiedBy: this.loginData.email,
                roleId: roleTemplate.superAdminRoleID,
                roleName: roleTemplate.superAdminRoleName
              };

              this.superAdminService.approvesuperadminuser(approvePayload).subscribe({
                next: (res: any) => {
                  this.loadingService.hideLoading();
                  
                  // Check for success - handle both success: true and statusCode: 200
                  if (res?.success === true || res?.statusCode === 200) {
                    // Save role assignment
                    this.saveUserRoleAssignment(user.userID, roleTemplate.superAdminRoleID);
                    
                    // Optimistically update the user object with the new role
                    const userIndex = this.users.findIndex((u: any) => u.userID === user.userID);
                    if (userIndex !== -1) {
                      // Update superAdminRoleName directly on user object (matches backend response structure)
                      this.users[userIndex].superAdminRoleID = roleTemplate.superAdminRoleID;
                      this.users[userIndex].superAdminRoleName = roleTemplate.superAdminRoleName;
                      // Update approval status
                      this.users[userIndex].isApproved = true;
                      this.users[userIndex].isActive = true;
                      // Note: roleName will remain "SUPER_ADMIN" - we use superAdminRoleName for display
                    }
                    
                    this.clearSelectedFeatureActivities();
                    this.selectedUserRole[user.userID] = null;
                    this.getSuperAdminUsers();
                    
                    // Trigger event to refresh role count in Role Management
                    window.dispatchEvent(new CustomEvent('role-assignment-updated'));
                    
                    this.toastService.add({
                      severity: 'success',
                      summary: 'Success - User Approval',
                      detail: res?.message || 'User approved successfully with role assignment!',
                      life: 3000
                    });
                  } else {
                    // API returned but with success: false
                    this.toastService.add({
                      severity: 'error',
                      summary: 'Approval Error',
                      detail: res?.message || 'Failed to approve user. Please try again.',
                      life: 3000
                    });
                  }
                },
                error: (err: any) => {
                  this.loadingService.hideLoading();
                  const errorMessage = this.userService.getErrorMassage() || 'Failed to approve user. Please try again.';
                  this.toastService.add({
                    severity: 'error',
                    summary: 'Approval Error',
                    detail: errorMessage,
                    life: 3000
                  });
                }
              });
            } else {
              this.loadingService.hideLoading();
              this.toastService.add({
                severity: 'error',
                summary: 'Update Error',
                detail: updateRes?.message || 'Failed to assign role to user.',
                life: 3000
              });
            }
          },
          error: (err: any) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Update Error',
              detail: this.userService.getErrorMassage() || 'Failed to assign role to user.',
              life: 3000
            });
          }
        });
      },
      reject: () => {
        // User cancelled
      }
    });
  }

  rejectUser(index: number) {
    this.loadingService.showLoading();
    const user = this.users[index];

    const rejectPayload = {
      userID: user.userID,
      rejectedBy: this.loginData.email
    };

    this.superAdminService.rejectsuperadminuser(rejectPayload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.clearSelectedFeatureActivities();
        this.getSuperAdminUsers();
        this.toastService.add({
          severity: 'success',
          summary: 'User Rejected',
          detail: 'User has been rejected successfully.',
          life: 3000
        });
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Rejection Error',
          detail: this.userService.getErrorMassage(),
          life: 3000
        });
      }
    });
  }

  deleteUser(index: number, isAdmin: boolean, user: any) {
    if (user?.userID === this.loginData?.userID) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Cannot Deactivate',
        detail: 'You cannot deactivate yourself.',
        life: 3000
      });
      return;
    }

    const action = user.isActive ? 'deactivate' : 'activate';
    const message = user.isActive 
      ? 'Are you sure you want to deactivate this user?'
      : 'Are you sure you want to activate this user?';

    this.confirmationService.confirm({
      message: message,
      header: 'Confirmation',
      accept: () => {
        this.loadingService.showLoading();
        const statusPayload = {
          userID: user.userID,
          isActive: !user.isActive,
          updatedBy: this.loginData.email
        };

        this.superAdminService.changesuperadminuserstatus(statusPayload).subscribe({
          next: (res: any) => {
            this.loadingService.hideLoading();
            this.getSuperAdminUsers();
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: `User ${user.isActive ? 'deactivated' : 'activated'} successfully!`,
              life: 3000
            });
          },
          error: (err: any) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: this.userService.getErrorMassage(),
              life: 3000
            });
          }
        });
      }
    });
  }

  updateUser(index: number) {
    const temp = this.users[index];
    this.editUser = temp;
    this.editUserModal = true;
    this.showRoleError = false;
    this.selectedRoleId = null;

    // Ensure role templates are loaded before opening modal
    if (this.roleTemplates.length === 0) {
      this.loadRoleTemplates();
    }

    this.loadingService.showLoading();
    this.superAdminService.getsuperadminuserdetails(temp.userID).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.userData = res.data;
          
          // Ensure isActive is set (default to true if not provided)
          if (this.userData.isActive === undefined || this.userData.isActive === null) {
            this.userData.isActive = true;
          }
          
          // Store original isActive value to detect changes
          this.originalIsActive = this.userData.isActive;
          
          // Ensure role templates are loaded (in case they weren't before)
          if (this.roleTemplates.length === 0) {
            this.loadRoleTemplates();
          }
          
          // Set selected role ID from user's current role
          if (this.userData.superAdminRoleID) {
            this.selectedRoleId = Number(this.userData.superAdminRoleID);
          } else if (this.userData.superAdminRoleName) {
            // Find role by name if ID not available
            const matchingRole = this.roleTemplates.find(
              (r: any) => r.superAdminRoleName === this.userData.superAdminRoleName
            );
            if (matchingRole) {
              this.selectedRoleId = Number(matchingRole.superAdminRoleID);
            }
          }
        }
      },
      error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error - User Update',
          detail: this.userService.getErrorMassage()
        });
      }
    });
  }

  onFeatureActivityChange(userId: number, featureActivities: any[]) {
    this.selectedFeatureActivities[userId] = featureActivities || [];
    this.showRoleError = false;
  }

  onRoleDropdownChange(selectedRole: any) {
    // Handle both object and ID cases (same pattern as Company User Management)
    if (selectedRole) {
      const roleId = selectedRole.superAdminRoleID || selectedRole;
      this.selectedRoleId = Number(roleId);
      this.showRoleError = false;
    } else {
      // Only clear if explicitly null/undefined
      if (selectedRole === null || selectedRole === undefined) {
        this.selectedRoleId = null;
        this.showRoleError = true;
      }
    }
  }

  onUpdateUser() {
    // Validate role selection
    if (!this.selectedRoleId) {
      this.showRoleError = true;
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please select an Access Level.'
      });
      return;
    }

    // Ensure role templates are loaded
    if (this.roleTemplates.length === 0) {
      this.showRoleError = true;
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Roles are still loading. Please wait a moment and try again.'
      });
      // Try to reload roles
      this.loadRoleTemplates();
      return;
    }

    // Find the selected role template (convert both to numbers for comparison)
    const selectedRoleIdNum = Number(this.selectedRoleId);
    const selectedRole = this.roleTemplates.find((r: any) => Number(r.superAdminRoleID) === selectedRoleIdNum);
    if (!selectedRole) {
      this.showRoleError = true;
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Selected role not found. Please refresh the page and try again.'
      });
      return;
    }

    // Extract feature activities from the selected role
    const featureActivities = this.extractFeatureActivitiesFromRole(selectedRole);

    // Check if user is trying to deactivate themselves
    if (this.userData.userID === this.loginData?.userID && this.userData.isActive === false) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Cannot Deactivate',
        detail: 'You cannot deactivate yourself.',
        life: 3000
      });
      return;
    }

    this.loadingService.showLoading();
    const updatePayload = {
      userID: this.userData.userID,
      firstName: this.userData.firstName,
      lastName: this.userData.lastName,
      email: this.userData.email,
      featureActivities: featureActivities,
      updatedBy: this.loginData.email,
      superAdminRoleIDs: [this.selectedRoleId],
      isPrivilegeModified: true,
      isActive: this.userData.isActive !== undefined ? this.userData.isActive : true // Include isActive status
    };

    this.superAdminService.updatesuperadminuser(updatePayload).subscribe({
      next: (res: any) => {
        if (res.success || res?.statusCode === 200) {
          // Check if isActive status has changed
          const isActiveChanged = this.originalIsActive !== null && 
                                  this.originalIsActive !== this.userData.isActive;
          
          // If isActive has changed, also update status via changesuperadminuserstatus API
          if (isActiveChanged) {
            const statusPayload = {
              userID: this.userData.userID,
              isActive: this.userData.isActive,
              updatedBy: this.loginData.email
            };
            
            this.superAdminService.changesuperadminuserstatus(statusPayload).subscribe({
              next: (statusRes: any) => {
                this.loadingService.hideLoading();
                this.editUserModal = false;
                this.selectedRoleId = null;
                this.originalIsActive = null;
                
                // Optimistically update the user in the list
                const userIndex = this.users.findIndex((u: any) => u.userID === this.userData.userID);
                if (userIndex !== -1) {
                  this.users[userIndex].isActive = this.userData.isActive;
                  this.users[userIndex].superAdminRoleID = this.selectedRoleId;
                  // Update role name if available
                  const updatedRole = this.roleTemplates.find((r: any) => r.superAdminRoleID === this.selectedRoleId);
                  if (updatedRole) {
                    this.users[userIndex].superAdminRoleName = updatedRole.superAdminRoleName;
                  }
                }
                
                // Refresh user list after a short delay to ensure backend has processed
                setTimeout(() => {
                  this.getSuperAdminUsers();
                }, 500);
                
                const statusMessage = this.userData.isActive 
                  ? 'User updated and activated successfully!' 
                  : 'User updated and deactivated successfully!';
                this.toastService.add({
                  severity: 'success',
                  summary: 'Success - User Update',
                  detail: statusMessage
                });
              },
              error: (statusErr: any) => {
                // Even if status update fails, user update succeeded
                this.loadingService.hideLoading();
                this.editUserModal = false;
                this.selectedRoleId = null;
                this.originalIsActive = null;
                
                // Refresh user list
                setTimeout(() => {
                  this.getSuperAdminUsers();
                }, 500);
                
                this.toastService.add({
                  severity: 'warn',
                  summary: 'Partial Success - User Update',
                  detail: 'User details updated, but status update failed. Please try updating status separately.',
                  life: 5000
                });
              }
            });
          } else {
            // No status change, just refresh normally
            this.loadingService.hideLoading();
            this.editUserModal = false;
            this.selectedRoleId = null;
            this.originalIsActive = null;
            
            // Optimistically update the user in the list
            const userIndex = this.users.findIndex((u: any) => u.userID === this.userData.userID);
            if (userIndex !== -1) {
              this.users[userIndex].superAdminRoleID = this.selectedRoleId;
              // Update role name if available
              const updatedRole = this.roleTemplates.find((r: any) => r.superAdminRoleID === this.selectedRoleId);
              if (updatedRole) {
                this.users[userIndex].superAdminRoleName = updatedRole.superAdminRoleName;
              }
            }
            
            this.getSuperAdminUsers();
            this.toastService.add({
              severity: 'success',
              summary: 'Success - User Update',
              detail: 'User updated successfully!'
            });
          }
        } else {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error - User Update',
            detail: res.message || 'Failed to update user.'
          });
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error - User Update',
          detail: this.userService.getErrorMassage()
        });
      }
    });
  }

  toggleEditUserModal() {
    this.editUserModal = false;
    this.userData = null;
    this.selectedRoleId = null;
    this.originalIsActive = null;
    if (this.editUser) {
      delete this.selectedFeatureActivities[this.editUser.userID];
    }
    this.editUser = null;
    this.showRoleError = false;
  }

  onPageChange(page: number) {
    this.currentPage = page;
    this.getSuperAdminUsers();
  }

  openAddUserDialog() {
    this.selectedFeatureActivities['new'] = [];
    this.selectedInviteRoleId = null;
    this.showRoleError = false;
    this.showAddUserDialog = true;
    // Ensure role templates are loaded
    if (this.roleTemplates.length === 0) {
      this.loadRoleTemplates();
    }
  }

  closeAddUserDialog() {
    this.showAddUserDialog = false;
    delete this.selectedFeatureActivities['new'];
    this.selectedInviteRoleId = null;
    this.showRoleError = false;
  }

  inviteFormData: any = null;

  onInviteFormDataReady(formData: any) {
    this.inviteFormData = formData;
    this.onInviteSubmit();
  }

  onInviteRoleChange(event: any) {
    // Handle role selection change for invite
    if (event && event !== null && event !== undefined) {
      let roleId: number;
      
      // Handle both object and direct ID values
      if (typeof event === 'object' && event.superAdminRoleID) {
        roleId = event.superAdminRoleID;
      } else if (typeof event === 'number') {
        roleId = event;
      } else {
        roleId = parseInt(event);
      }
      
      if (!isNaN(roleId) && roleId > 0) {
        this.selectedInviteRoleId = roleId;
        this.showRoleError = false;
      } else {
        this.selectedInviteRoleId = null;
        this.showRoleError = true;
      }
    } else {
      this.selectedInviteRoleId = null;
      this.showRoleError = true;
    }
  }

  onInviteSubmit() {
    // Validate role selection
    if (!this.selectedInviteRoleId) {
      this.showRoleError = true;
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please select a User Role before inviting the user.',
        life: 3000
      });
      return;
    }

    // Ensure role templates are loaded
    if (this.roleTemplates.length === 0) {
      this.showRoleError = true;
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Roles are still loading. Please wait a moment and try again.'
      });
      this.loadRoleTemplates();
      return;
    }

    // Find the selected role template
    const selectedRoleIdNum = Number(this.selectedInviteRoleId);
    const selectedRole = this.roleTemplates.find((r: any) => Number(r.superAdminRoleID) === selectedRoleIdNum);
    if (!selectedRole) {
      this.showRoleError = true;
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Selected role not found. Please refresh the page and try again.'
      });
      return;
    }

    // Extract feature activities from the selected role
    const featureActivities = this.extractFeatureActivitiesFromRole(selectedRole);

    // Get form data from invite modal and submit with role and feature-activities
    if (this.inviteFormData) {
      const payload: any = {
        firstName: this.inviteFormData.firstName,
        lastName: this.inviteFormData.lastName,
        email: this.inviteFormData.email,
        featureActivities: featureActivities,
        superAdminRoleIDs: [this.selectedInviteRoleId],
        isPrivilegeModified: true,
        invitedBy: this.loginData.email
      };

      this.loadingService.showLoading();
      this.superAdminService.invitesuperadminuser(payload).subscribe({
        next: (res: any) => {
          this.loadingService.hideLoading();
          if (res?.success || res?.statusCode === 200) {
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: res?.message || 'SuperAdmin user invitation sent successfully.'
            });
            this.onUserCreated();
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Invite Failed',
              detail: res?.message || 'Unable to send SuperAdmin user invite.'
            });
          }
        },
        error: (error) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage() || 'Failed to send invitation'
          });
        }
      });
    }
  }

  onUserCreated() {
    this.closeAddUserDialog();
    this.getSuperAdminUsers();
  }

  openFeatureActivityDialog(user: any, index: number) {
    this.currentUserForFeatureActivity = user;
    this.currentUserIndex = index;
    if (!this.selectedFeatureActivities[user.userID]) {
      this.selectedFeatureActivities[user.userID] = [];
    }
    this.showFeatureActivityDialog = true;
  }

  closeFeatureActivityDialog() {
    this.showFeatureActivityDialog = false;
    this.currentUserForFeatureActivity = null;
    this.currentUserIndex = -1;
  }

  onFeatureActivityDialogChange(featureActivities: any[]) {
    if (this.currentUserForFeatureActivity) {
      this.selectedFeatureActivities[this.currentUserForFeatureActivity.userID] = featureActivities;
    }
  }

  saveFeatureActivities() {
    if (this.currentUserForFeatureActivity) {
      const featureActivities = this.selectedFeatureActivities[this.currentUserForFeatureActivity.userID];
      if (!featureActivities || featureActivities.length === 0) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Permissions Required',
          detail: 'Please select at least one feature-activity permission.',
          life: 3000
        });
        return;
      }
      this.closeFeatureActivityDialog();
    }
  }
}


