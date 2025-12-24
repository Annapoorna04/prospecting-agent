import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormGroup, FormBuilder } from '@angular/forms';
import { MessageService, ConfirmationService } from 'primeng/api';
import { Subscription, debounceTime, forkJoin, lastValueFrom, map } from 'rxjs';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { SuperAdminServiceService } from '../super-admin-service.service';

@Component({
  selector: 'hb-superadmin-role-management',
  templateUrl: './super-admin-role-management.component.html',
  styleUrl: './super-admin-role-management.component.scss'
})
export class SuperAdminRoleManagementComponent implements OnInit, OnDestroy {

  loginData: any = localStorage.getItem('loginData')

  rolePermissonForm: FormGroup = new FormGroup({})
  roleAddForm: FormGroup = new FormGroup({})

  constructor(
    public superAdminService: SuperAdminServiceService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private fb: FormBuilder,
    private confirmationService: ConfirmationService,
    private userService: UserService
  ) {
    if (this.loginData)
      this.loginData = JSON.parse(this.loginData);
  }

  users: any[] = []
  totalRecord: any = null
  currentPage: any = 1
  rowPerpage: any = 10
  roleAddPopup = false
  displayActionModal: boolean = false;

  searchForm: FormGroup = new FormGroup({})
  obs: Subscription = new Subscription;
  addRoleData: any = {
    featurePrivileges: [],
    superAdminRoleName: '',
    description: ''
  }
  allRoles: any[] = [] // Client-side role templates
  originalRoles: any[] = []
  ngOnInit() {
    this.searchForm = this.fb.group({
      searchStr: [null],
      accessLevel: [null],
      action: [null],
    })

    this.obs = this.searchForm.controls['searchStr'].valueChanges
      .pipe(debounceTime(500))
      .subscribe((searchTerm: any) => {
        this.filterRoles(searchTerm);
      });

    this.getRolesAndPrivileges()
    
    // Listen for role assignment updates from User Management
    this.roleAssignmentUpdateHandler = () => {
      this.calculateAssociatedUsers();
    };
    window.addEventListener('role-assignment-updated', this.roleAssignmentUpdateHandler);
  }
  
  private roleAssignmentUpdateHandler: (() => void) | null = null;
  
  ngOnDestroy() {
    // Clean up event listener
    if (this.roleAssignmentUpdateHandler) {
      window.removeEventListener('role-assignment-updated', this.roleAssignmentUpdateHandler);
    }
  }
  
  featuresList: any = []
  initialFeaturesList: any = []
  filteredFeatureList: any = []
  async getRolesAndPrivileges() {
    this.loadingService.showLoading();
    this.allRoles = []
    try {
      const featuresResponse = await lastValueFrom(this.superAdminService.getallsuperadminfeaturesActivity())
      // Ensure featuresList is always an array
      this.featuresList = (featuresResponse?.data && Array.isArray(featuresResponse.data)) 
        ? featuresResponse.data 
        : [];
      
      if (this.featuresList.length === 0) {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Features',
          detail: 'Failed to load features. Please try again.',
        });
        return;
      }
      
      // Load roles from backend API (shared across all SuperAdmin users)
      this.loadRoleTemplates();
      
      // Refresh associated users count after roles are loaded
      setTimeout(() => {
        this.calculateAssociatedUsers();
      }, 1000);
      
      this.loadingService.hideLoading();
      
    } catch (error) {
      this.loadingService.hideLoading();
      this.featuresList = [];
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Features',
        detail: 'Failed to load features. Please try again.',
      });
      return;
    }
  }

  loadRoleTemplates() {
    // Load roles from backend API (shared across all SuperAdmin users)
    this.superAdminService.getallsuperadminrolesandprivilege().subscribe({
      next: (res: any) => {
        if (res?.success && res?.data) {
          this.allRoles = Array.isArray(res.data) ? res.data : [];
          this.originalRoles = JSON.parse(JSON.stringify(this.allRoles));
          
          // Ensure associatedUsers is set for each role (backend should provide this)
          this.allRoles.forEach((role: any) => {
            if (role.associatedUsers === undefined || role.associatedUsers === null) {
              role.associatedUsers = 0;
            }
          });
        } else {
          this.allRoles = [];
          this.originalRoles = [];
        }
        // Transform roles after loading
        this.transformRoleTemplates();
      },
      error: (err: any) => {
        this.allRoles = [];
        this.originalRoles = [];
        // Transform even on error to ensure UI doesn't break
        this.transformRoleTemplates();
      }
    });
  }

  saveRoleTemplates() {
    // No longer needed - roles are saved via backend APIs
    // This method is kept for backward compatibility but does nothing
  }

  transformRoleTemplates() {
    // Transform templates to include feature names and prepare for display
    this.initialFeaturesList = JSON.parse(JSON.stringify(this.featuresList));
    this.filteredFeatureList = JSON.parse(JSON.stringify(this.featuresList));

    // Build filtered feature list structure
    let restructuredData: any = {};
    this.filteredFeatureList.forEach((item: any) => {
      const { superAdminFeatureId } = item;
      restructuredData[superAdminFeatureId] = item;
    });
    this.filteredFeatureList = restructuredData;

    // Transform roles to include feature names
    this.allRoles.forEach((role: any) => {
      if (role.featuresActivities) {
        role.featuresActivities.forEach((featurePrivilege: any) => {
          const featureIndex = this.featuresList.findIndex(
            (f: any) => f.superAdminFeatureId === featurePrivilege.superAdminFeatureId
          );
          if (featureIndex > -1) {
            featurePrivilege.superAdminFeatureName = this.featuresList[featureIndex].superAdminFeatureName;
          }
          // Initialize selectedFeature array
          if (!featurePrivilege.selectedFeature) {
            featurePrivilege.selectedFeature = featurePrivilege.features?.map((f: any) => f.superAdminActivityId) || [];
          }
          // Ensure selectedFeature is always an array
          if (!Array.isArray(featurePrivilege.selectedFeature)) {
            featurePrivilege.selectedFeature = [];
          }
        });
      }
    });
    
    // Calculate associated users count
    this.calculateAssociatedUsers();
  }

  calculateAssociatedUsers() {
    // Associated users count should come from backend API response
    // If not provided, we'll use localStorage as fallback (for backward compatibility)
    // But ideally, backend should calculate and return this count
    
    // First, check if backend provided the count
    let needsCalculation = false;
    this.allRoles.forEach((role: any) => {
      if (role.associatedUsers === undefined || role.associatedUsers === null) {
        needsCalculation = true;
      }
    });
    
    // If backend didn't provide counts, calculate from localStorage (fallback)
    if (needsCalculation) {
      const userRoleAssignments = localStorage.getItem('superadmin-user-role-assignments');
      let assignments: { [key: number]: number } = {}; // { userID: roleID }
      
      if (userRoleAssignments) {
        try {
          assignments = JSON.parse(userRoleAssignments);
        } catch (e) {
          assignments = {};
        }
      }
      
      // Count users for each role
      this.allRoles.forEach((role: any) => {
        if (role.associatedUsers === undefined || role.associatedUsers === null) {
          const count = Object.values(assignments).filter((roleID: any) => roleID === role.superAdminRoleID).length;
          role.associatedUsers = count || 0;
        }
      });
    }
  }

  getFeatureValueList(id: any) {
    let temp = JSON.parse(JSON.stringify(this.featuresList))
    temp = temp.filter((e: any) => {
      return e?.superAdminFeatureId == id
    })
    return temp[0]?.featuresActivities
  }

  getFeaturePrivilegeForRole(role: any, featureId: number): any {
    if (!role.featuresActivities) {
      role.featuresActivities = [];
    }

    // Find existing feature privilege
    let featurePrivilege = role.featuresActivities.find(
      (fp: any) => fp.superAdminFeatureId === featureId
    );

    // If not found, create a new one
    if (!featurePrivilege) {
      const feature = this.featuresList.find((f: any) => f.superAdminFeatureId === featureId);
      if (feature) {
        featurePrivilege = {
          superAdminFeatureId: featureId,
          superAdminFeatureName: feature.superAdminFeatureName,
          selectedFeature: [], // Default to empty (No Access)
          features: []
        };
        role.featuresActivities.push(featurePrivilege);
      }
    }

    // Ensure selectedFeature is always an array
    if (!featurePrivilege || !Array.isArray(featurePrivilege.selectedFeature)) {
      if (featurePrivilege) {
        featurePrivilege.selectedFeature = featurePrivilege.selectedFeature || [];
      }
    }

    return featurePrivilege;
  }

  transformRoles(roles: any[]): any[] {
    const transformedRoles: any[] = [];

    roles.forEach(role => {
      const privilegeMap: Map<number, any[]> = new Map();

      role.featurePrivilegeList.forEach((privilege: any) => {
        const { featureID, superAdminActivityId, activity } = privilege;

        if (!privilegeMap.has(featureID)) {
          privilegeMap.set(featureID, []);
        }

        const featurePrivileges = privilegeMap.get(featureID)!;

        featurePrivileges.push({
          superAdminActivityId,
          superAdminActivityName: activity
        });
      });

      const featureGroups = Array.from(privilegeMap.entries()).map(([featureID, activities]) => ({
        superAdminFeatureId: featureID,
        features: activities
      }));

      transformedRoles.push({
        associatedUsers: role.associatedUsers,
        superAdminRoleID: role.superAdminRoleID,
        superAdminRoleName: role.superAdminRoleName,
        description: role.description,
        featuresActivities: featureGroups,
      });
    });

    return transformedRoles;
  }

  checkNoAccess(e: any, val: any) {
    // Ensure val.featuresActivities exists and is an array
    if (!val?.featuresActivities || !Array.isArray(val.featuresActivities)) {
      return;
    }

    if (e?.itemValue?.superAdminActivityName == 'No Access') {
      val.featurePrivileges = [e?.itemValue?.superAdminActivityId]
    } else {
      const noAccessIndex = val.featuresActivities.findIndex((activity: any) => activity.superAdminActivityName === 'No Access');
      let createIndex: any = -1;
      
      if (val?.superAdminFeatureName == 'Job Posting') {
        if (noAccessIndex !== -1) {
          const noAccessId = val.featuresActivities[noAccessIndex]?.superAdminActivityId;
          if (noAccessId && val.featurePrivileges) {
            val.featurePrivileges = val.featurePrivileges.filter((id: any) => id !== noAccessId);
          }
        }
      }

      if (val?.superAdminFeatureName == 'User Management' || val?.superAdminFeatureName == 'Job Seeker Management ' || val?.superAdminFeatureName == 'Company Interview' || val?.superAdminFeatureName == 'Accounts/Billings') {
        createIndex = val.featuresActivities.findIndex((activity: any) => activity.superAdminActivityName === 'View');
      }

      if (val?.superAdminFeatureName == 'Interviewer Management') {
        createIndex = val.featuresActivities.findIndex((activity: any) => activity.superAdminActivityName === 'Freelancer');
      }

      // Only proceed if createIndex is valid
      if (createIndex !== -1 && createIndex !== undefined && val.featuresActivities[createIndex]) {
        const newActivityId = val.featuresActivities[createIndex].superAdminActivityId;
        if (newActivityId && val.featurePrivileges) {
          if (!val.featurePrivileges.includes(newActivityId)) {
            val.featurePrivileges.push(newActivityId);
          }
        }
      }

      if (noAccessIndex !== -1 && val.featuresActivities[noAccessIndex]) {
        const noAccessId = val.featuresActivities[noAccessIndex].superAdminActivityId;
        if (noAccessId && val.featurePrivileges) {
          val.featurePrivileges = val.featurePrivileges.filter((id: any) => id !== noAccessId);
        }
      }
    }
  }

  checkNoAccessTableData(e: any, val: any, role: any) {
    // Ensure filteredFeatureList and featuresActivities exist
    const featureData = this.filteredFeatureList[val?.superAdminFeatureId];
    if (!featureData?.featuresActivities || !Array.isArray(featureData.featuresActivities)) {
      return;
    }

    if (e?.itemValue?.superAdminActivityName == 'No Access') {
      val.selectedFeature = [e?.itemValue?.superAdminActivityId]
    } else {
      let noAccessIndex = featureData.featuresActivities.findIndex((activity: any) => activity.superAdminActivityName === 'No Access');

      let createIndex: any = -1;
      if (val?.superAdminFeatureName == 'Job Posting') {
        if (noAccessIndex !== -1 && featureData.featuresActivities[noAccessIndex]) {
          const noAccessId = featureData.featuresActivities[noAccessIndex].superAdminActivityId;
          if (noAccessId && val.selectedFeature) {
            val.selectedFeature = val.selectedFeature.filter((id: any) => id !== noAccessId);
          }
        }
      }

      if (val?.superAdminFeatureName == 'User Management' || val?.superAdminFeatureName == 'Job Seeker Management ' || val?.superAdminFeatureName == 'Company Interview' || val?.superAdminFeatureName == 'Accounts/Billings') {
        createIndex = featureData.featuresActivities.findIndex((activity: any) => activity.superAdminActivityName === 'View');
      }

      if (val?.superAdminFeatureName == 'Interviewer Management') {
        createIndex = featureData.featuresActivities.findIndex((activity: any) => activity.superAdminActivityName === 'Freelancer');
      }

      // Only proceed if createIndex is valid
      if (createIndex !== -1 && createIndex !== undefined && featureData.featuresActivities[createIndex]) {
        const newActivityId = featureData.featuresActivities[createIndex].superAdminActivityId;
        if (newActivityId && val.selectedFeature) {
          if (!val.selectedFeature.includes(newActivityId)) {
            val.selectedFeature.push(newActivityId);
          }
        }
      }

      if (noAccessIndex !== -1 && featureData.featuresActivities[noAccessIndex]) {
        const noAccessId = featureData.featuresActivities[noAccessIndex].superAdminActivityId;
        if (noAccessId && val.selectedFeature) {
          val.selectedFeature = val.selectedFeature.filter((id: any) => id !== noAccessId);
        }
      }
    }
    this.updateRole(val, role)
  }

  updateRole(data: any, role: any) {
    // Update role privileges via backend API
    let formObject: any = {};
    formObject.superAdminRoleID = role?.superAdminRoleID;
    formObject.featureID = data?.superAdminFeatureId;
    formObject.superAdminActivityIds = data?.selectedFeature;
    formObject.updatedBy = this.loginData.email;

    this.loadingService.showLoading();
    this.superAdminService.updatesuperadminroleprivileges(formObject).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        if (res?.success || res?.statusCode === 200) {
          // Reload roles from backend to get updated data
          this.getRolesAndPrivileges();
          
          // Refresh privileges if current user has this role
          this.refreshUserPrivilegesIfNeeded(role?.superAdminRoleID);
          
          this.toastService.add({
            summary: 'Success - User Roles',
            severity: 'success',
            detail: res?.message || 'Role updated successfully!',
          });
        } else {
          this.toastService.add({
            summary: 'Error - User Roles',
            severity: 'error',
            detail: res?.message || 'Failed to update role. Please try again.',
          });
        }
      },
      error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Error - User Roles',
          severity: 'error',
          detail: this.userService.getErrorMassage() || 'Failed to update role. Please try again.',
        });
        // Reload to ensure UI is in sync
        this.getRolesAndPrivileges();
      }
    });
  }

  onPageChange(e: any) {
    this.currentPage = e.page + 1
    this.rowPerpage = e.rows
  }

  /**
   * Refresh current user's privileges if they have the updated role
   * @param updatedRoleID - The role ID that was just updated
   */
  refreshUserPrivilegesIfNeeded(updatedRoleID: number) {
    try {
      const loginDataStr = localStorage.getItem('loginData');
      if (!loginDataStr || loginDataStr === 'undefined' || loginDataStr === 'null') {
        return;
      }

      const currentUserData = JSON.parse(loginDataStr);
      const currentUserRoleID = currentUserData?.superAdminRoleID;

      // Check if current user has the updated role
      if (currentUserRoleID === updatedRoleID) {
        // Refresh privileges from backend
        this.superAdminService.getSuperAdminLoginDetails().subscribe({
          next: (response: any) => {
            if (response?.success && response?.data) {
              const oldPrivileges = currentUserData?.userPrevilegeForCache || [];
              const newPrivileges = response.data?.userPrevilegeForCache || [];
              
              // Check if privileges actually changed
              const privilegesChanged = JSON.stringify(oldPrivileges.sort()) !== JSON.stringify(newPrivileges.sort());
              
              if (!privilegesChanged) {
                // Backend returned same privileges - this indicates backend needs to recalculate
                this.toastService.add({
                  severity: 'warn',
                  summary: 'Privileges Not Updated',
                  detail: 'Backend returned same privileges. Please ensure the backend recalculates privileges from the updated role. You may need to log out and log back in.',
                  life: 8000
                });
                return;
              }

              // Update localStorage with new privileges
              const updatedLoginData = {
                ...currentUserData,
                userPrevilegeForCache: response.data?.userPrevilegeForCache || [],
                userFeatureActivityDTOs: response.data?.userFeatureActivityDTOs || []
              };

              localStorage.setItem('loginData', JSON.stringify(updatedLoginData));

              // Also store privileges separately
              if (updatedLoginData.userPrevilegeForCache && updatedLoginData.userPrevilegeForCache.length > 0) {
                localStorage.setItem('superAdminPrivileges', JSON.stringify({
                  cache: updatedLoginData.userPrevilegeForCache,
                  details: updatedLoginData.userFeatureActivityDTOs
                }));
              }

              // Dispatch event to refresh sidebar and other components
              window.dispatchEvent(new CustomEvent('privileges-refreshed'));

              this.toastService.add({
                severity: 'success',
                summary: 'Privileges Updated',
                detail: 'Your privileges have been refreshed. The page will reload in 2 seconds.',
                life: 5000
              });

              // Reload the page after a short delay to apply new privileges
              setTimeout(() => {
                window.location.reload();
              }, 2000);
            } else {
              this.toastService.add({
                severity: 'error',
                summary: 'Failed to Refresh Privileges',
                detail: 'Could not fetch updated privileges. Please log out and log back in to see changes.',
                life: 5000
              });
            }
          },
          error: (err: Error) => {
            this.toastService.add({
              severity: 'error',
              summary: 'Error Refreshing Privileges',
              detail: 'Failed to refresh privileges. Please log out and log back in to see changes.',
              life: 5000
            });
          }
        });
      }
    } catch (error) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'An error occurred while refreshing privileges. Please log out and log back in.',
        life: 5000
      });
    }
  }

  accessLabelValueList = [
    { name: 'View', value: 'VIEW' },
    { name: 'Update', value: 'UPDATE' },
    { name: 'Update/Delete', value: 'UPDATE/DELETE' },
    { name: 'No Access', value: 'NO ACCESS' },
  ]

  isNoAccessSelected(featurePrivilege: any): boolean {
    if (!featurePrivilege.selectedFeature || featurePrivilege.selectedFeature.length === 0) {
      return false;
    }
    
    const noAccessActivity = this.filteredFeatureList[featurePrivilege.superAdminFeatureId]?.featuresActivities?.find(
      (activity: any) => activity.superAdminActivityName === 'No Access'
    );
    
    if (noAccessActivity) {
      return featurePrivilege.selectedFeature.includes(noAccessActivity.superAdminActivityId);
    }
    
    return false;
  }

  deleteRole(roles: any) {
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this role?',
      header: 'Confirmation',
      accept: () => {
        this.loadingService.showLoading();
        this.superAdminService.deletesuperadminroles(roles.superAdminRoleID).subscribe({
          next: (res: any) => {
            this.loadingService.hideLoading();
            if (res?.success || res?.statusCode === 200) {
              // Reload roles from backend
              this.getRolesAndPrivileges();
              this.toastService.add({
                severity: 'success',
                summary: 'Success - Delete Role',
                detail: res?.message || 'Role deleted successfully!'
              });
            } else {
              this.toastService.add({
                severity: 'error',
                summary: 'Error - Delete Role',
                detail: res?.message || 'Failed to delete role. Please try again.'
              });
            }
          },
          error: (err: Error) => {
            this.loadingService.hideLoading();
            let errorMessage = this.userService.getErrorMassage();
            
            if (errorMessage?.toLowerCase().includes('already been added') ||
                errorMessage?.toLowerCase().includes('in use')) {
              errorMessage = 'Cannot delete role. This role is currently assigned to users. Please reassign or remove users from this role before deleting.';
            }
            
            this.toastService.add({
              severity: 'error',
              summary: 'Error - Delete Role',
              detail: errorMessage || 'Failed to delete role. Please try again.'
            });
            // Reload to ensure UI is in sync
            this.getRolesAndPrivileges();
          }
        });
      },
      reject: () => {
      }
    })
  }

  onRoleChange(featurePrivilege: any, roles: any) {
    // Format payload for backend API
    let updatePayload: any = {};
    updatePayload.superAdminRoleID = roles.superAdminRoleID;
    updatePayload.featureID = featurePrivilege.superAdminFeatureId;
    updatePayload.superAdminActivityIds = featurePrivilege.selectedFeature || [];
    updatePayload.updatedBy = this.loginData.email;
    
    this.loadingService.showLoading();
    this.superAdminService.updatesuperadminroleprivileges(updatePayload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        if (res?.success || res?.statusCode === 200) {
          // Reload roles from backend to get updated data
          this.getRolesAndPrivileges();
          
          // Refresh privileges if current user has this role
          this.refreshUserPrivilegesIfNeeded(roles.superAdminRoleID);
          
          this.toastService.add({
            summary: 'Success - User Roles',
            severity: 'success',
            detail: res?.message || 'Role updated successfully!',
          });
        } else {
          this.toastService.add({
            summary: 'Error - User Roles',
            severity: 'error',
            detail: res?.message || 'Failed to update role. Please try again.',
          });
        }
      },
      error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Error - User Roles',
          severity: 'error',
          detail: this.userService.getErrorMassage() || 'Failed to update role. Please try again.',
        });
        // Reload to ensure UI is in sync
        this.getRolesAndPrivileges();
      }
    });
  }

  closeRoleAddPopup() {
    this.roleAddPopup = false
    // Ensure initialFeaturesList is an array before copying
    if (Array.isArray(this.initialFeaturesList) && this.initialFeaturesList.length > 0) {
      this.featuresList = JSON.parse(JSON.stringify(this.initialFeaturesList))
    } else {
      // If initialFeaturesList is not available, keep current featuresList or reset to empty
      this.featuresList = Array.isArray(this.featuresList) ? this.featuresList : [];
    }
    // Reset form data
    this.addRoleData.superAdminRoleName = ''
    this.addRoleData.description = ''
    this.addRoleData.featurePrivileges = []
    // Reset feature privileges in featuresList
    if (Array.isArray(this.featuresList)) {
      this.featuresList.forEach((feature: any) => {
        feature.featurePrivileges = []
      })
    }
    this.roleAddForm.reset()
    // Don't call ngOnInit - it's not needed and might cause issues
  }

  filterRoles(searchTerm: string) {
    if (!searchTerm || searchTerm.trim() === '') {
      this.allRoles = JSON.parse(JSON.stringify(this.originalRoles));
      return;
    }

    const filteredRoles = this.originalRoles?.filter((role: any) => {
      const roleName = role.superAdminRoleName?.toLowerCase() || '';
      const description = role.description?.toLowerCase() || '';
      const searchLower = searchTerm.toLowerCase();
      
      return roleName.includes(searchLower) || description.includes(searchLower);
    });

    this.allRoles = filteredRoles;
  }

  addRole() {
    // Ensure featuresList is an array
    if (!Array.isArray(this.featuresList) || this.featuresList.length === 0) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Add Role',
        detail: 'Features not loaded. Please refresh the page and try again.'
      });
      return;
    }

    const emptyPrivileges = [];
    if(this.featuresList.find((x: any) => !x.featurePrivileges)){
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Add Role',
        detail: 'Please enter all the details!'
      })
      return;
    }
    for (const feature of this.featuresList) {
      if (feature?.featurePrivileges.length === 0 || !feature?.featurePrivileges) {
        emptyPrivileges.push(feature);
      }
    }
    if (emptyPrivileges.length > 1 || this.addRoleData.description === '' || this.addRoleData.superAdminRoleName === '') {
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Add Role',
        detail: 'Please enter all the details!'
      })
      return;
    }

    // Validate loginData and email
    if (!this.loginData?.email) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Add Role',
        detail: 'User session not found. Please log in again.'
      })
      return;
    }

    let temp: any = []
    this.featuresList.forEach((e: any) => {
      e?.featurePrivileges.forEach((innere: any) => {
        let fo: any = {}
        fo.superAdminActivityId = innere
        fo.featureID = e.superAdminFeatureId
        temp.push(fo)
      })
    })

    // Prepare payload for backend API - create fresh object to ensure all fields are properly set
    let addRolePayload: any = {
      superAdminRoleName: this.addRoleData.superAdminRoleName,
      description: this.addRoleData.description,
      featurePrivileges: temp,
      CreatedBy: this.loginData.email
    };
    
    this.loadingService.showLoading();
    this.superAdminService.addsuperadminrole(addRolePayload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        if (res?.success || res?.statusCode === 200) {
          // Reload roles from backend to get the new role with proper ID
          this.getRolesAndPrivileges();
          this.closeRoleAddPopup();
          this.toastService.add({
            severity: 'success',
            summary: 'Success - Add Role',
            detail: res?.message || 'Role created successfully! You can now assign it to users.'
          });
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Error - Add Role',
            detail: res?.message || 'Failed to create role. Please try again.'
          });
        }
      },
      error: (err: Error) => {
        this.loadingService.hideLoading();
        const errorMessage = this.userService.getErrorMassage();
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Add Role',
          detail: errorMessage || 'Failed to create role. Please try again.'
        });
      }
    });
  }

}

