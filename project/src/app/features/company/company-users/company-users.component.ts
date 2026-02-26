import { Component, Inject, PLATFORM_ID, OnDestroy } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { ICompanyUser, IEditCompanyUserFormGroup } from '../models/company.model';
import { CompanyService } from '../services/company.service';
import { ICompany } from '../../../core/interfaces/company';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { IAppState } from '../../../core/store/core.state';
import { roles, userRoles, userRoleConstants } from '../../../shared/constants/shared.constants';
import { ICountry } from '../../../shared/models/master-data.model';
import { MessageService, ConfirmationService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { NavigationStart, Router } from '@angular/router';
import { Subscription, catchError, debounceTime, delayWhen, retryWhen, take, throwError, timer } from 'rxjs';
import { UserService } from '../../../shared/services/user.service';
import * as XLSX from 'xlsx';
import saveAs from 'file-saver';
import { validateEmailWithTwoDotsMax } from '../../../shared/validators/email-validators';
import { isPlatformBrowser } from "@angular/common";

@Component({
  selector: 'hb-company-users',
  templateUrl: './company-users.component.html',
  styleUrls: [ './company-users.component.scss' ]
})
export class CompanyUsersComponent implements OnDestroy {

  loginData: any = localStorage.getItem('loginData')

  userListForm: FormGroup = new FormGroup({})
  public routerSubscription: Subscription | undefined;

  selectedRoles: { [ key: number ]: any } = {};
  pendingUserRoles: any[] = [];

  constructor(
    public companyService: CompanyService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private router: Router,
    private fb: FormBuilder,
    private confirmationService: ConfirmationService,
    private userService: UserService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if (this.loginData)
      this.loginData = JSON.parse(this.loginData);

    this.userListForm = this.fb.group({
      data: new FormArray([])
    })

  }

  currentUser!: ICurrentUser | null;
  approvedUsers: ICompanyUser[] = [];
  pendingUsers: ICompanyUser[] = [];
  pendingUsersCount: number = 0;
  pendingUsersCountDisplay: string = '0';
  approvedgridActions: any[] = [];
  pendinggridActions: any[] = [];
  companyRoles = roles.company.filter(d => d !== 'SUPER_ADMIN');
  currentCompany!: ICompany | null;
  gridColumns: any = [];
  clonedUsers: { [ s: string ]: any; } = {};
  users: any[] = []
  totalRecord: any = null
  currentPage: any = 1
  rowPerpage: any = 10
  totalPages: number = 1

  // Cached privilege checks - evaluated once, not on every change detection
  canUpdate: boolean = false;
  canActivateDeactivate: boolean = false;

  roleList = [
    { name: 'Company Admin', value: 'Company_Admin', checked: false },
    { name: 'HR Manager', value: 'HR_Manager', checked: false },
    { name: 'Internal Interviewer', value: 'Internal_Interviewer', checked: false },
  ]
  showRoleError = false;
  displayActionModal: boolean = false;

  identityUserID: string | undefined = '';
  editUser: any | null = null;
  editUserModal: boolean = false;
  editUserForm!: FormGroup<IEditCompanyUserFormGroup>;
  isdCodes?: ICountry[] = [];
  assignRole = {
    showPopup: false,
    userId: 0,
    userName: ''
  }
  userRoles = userRoles;
  searchForm: FormGroup = new FormGroup({})

  userTypes = [
    { userType: userRoleConstants.companyAdmin, role: 'Admin' },
    { userType: userRoleConstants.companyUser, role: 'User' }
  ];

  actionOptions = [
    { label: 'All', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' },
    { label: 'Rejected', value: 'reject' },
    { label: 'Pending', value: 'pending' },
    { label: 'Deleted', value: 'deleted' }
  ];

  confirmationMessage: string = '';

  deleteUserModal: boolean = false;
  disableDelete: boolean = false;
  obs: Subscription = new Subscription;
  toDeleteIndex: number = -1;
  showFileUpload: boolean = false;
  fileSelected: boolean = false;
  selectedFile: any;
  showAddUserDialog: boolean = false;

  userData: any;
  clonedUserRoles: any;
  cloneRolePrevilage: any;
  featuresList: any = [];
  userRoleChanged = false;
  newUserPrivilege: any;
  selectedRoleId: number | null = null;

  ngOnInit() {
    // Cache privilege checks once during init to avoid repeated localStorage reads
    this.canUpdate = this.companyService.getRoleManagementPrivilege(3, 'Update');
    this.canActivateDeactivate = this.companyService.getRoleManagementPrivilege(3, 'Activate/Deactivate');

    this.gridColumns = [
      { title: 'Email', field: 'email', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Name', field: 'fullName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Mobile', field: 'mobile', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Access level', field: 'roleName', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: this.companyRoles.map(d => { return { name: d, value: d } }) } },
      { title: 'Active', field: 'isActive', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: [ { name: 'Active', value: 1 }, { name: 'Pending', value: 0 } ] } },
    ];

    this.approvedgridActions = [
      { text: 'View', action: 'VIEW', icon: 'pi pi-eye', classList: 'hb-action-icon hb-view-action' },
      { text: 'Edit', action: 'EDIT', icon: 'pi pi-file-edit', classList: 'hb-action-icon hb-edit-action' },
      { text: 'Delete', action: 'DELETE', icon: 'pi pi-trash', classList: 'hb-action-icon hb-danger-action' }
    ];

    this.pendinggridActions = [
      { text: 'Approve', action: 'APPROVE', icon: 'pi pi-check-circle', classList: 'hb-action-icon hb-edit-action' },
      { text: 'Reject', action: 'REJECT', icon: 'pi pi-times-circle', classList: 'hb-action-icon hb-danger-action' }
    ];

    this.editUserForm = this.companyService.editCompanyUserFormGroup();

    this.searchForm = this.fb.group({
      searchStr: [ null ],
      accessLevel: [ null ],
      action: [ null ],
      companyID: [ this.loginData?.companyID ],
    })

    if (isPlatformBrowser(this.platformId)) {
      const searchForm = localStorage.getItem("company-users-filter");
      if (searchForm) {
        this.searchForm.setValue(JSON.parse(searchForm))
      }
    }
    this.getCompanyUsers();
    if (this.companyService.profileUpdatePending) {
      this.companyService.profileUpdatePending = false;
    }

    this.obs = this.searchForm.controls[ 'searchStr' ].valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        this.getCompanyUsers(true) // Reset pagination on search
      });

    this.obs.add(
      this.companyService.onProfileUpdated().subscribe(() => this.getCompanyUsers())
    );

    this.companyService.getallrolesandprivilege(this.loginData.companyID).subscribe({
      next: (res: any) => {
        this.allRoles = [
          { companyRoleName: 'All' },
          ...res.data
        ];
        this.pendingUserRoles = res.data.filter((role: any) => role.companyRoleName !== 'All');
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Role Fetch',
          detail: this.userService.getErrorMassage()
        });
      }
    })
    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.handleNavigation(event.url);
      }
    });
  }
  allRoles: any[] = []

  roleChanged(roleValue: string, ev: any) {
    this.roleList.forEach(role => {
      if (role.value !== roleValue) {
        role.checked = false;
      } else {
        role.checked = ev.target.checked;
        if (role.checked !== true) {
          this.showRoleError = true;
        } else {
          this.showRoleError = false;
        }
      }
    });

  }

  clearSelectedRoles() {
    this.selectedRoles = {};
  }

  clearRoleSelection(userId: number) {
    if (this.selectedRoles[ userId ]) {
      delete this.selectedRoles[ userId ];
    }
  }

  getCompanyUsers(resetPage: boolean = false) {
    if (!this.searchForm || !this.loginData?.companyID) {
      console.warn("Blocked getCompanyUsers - form or login data not ready.");
      return;
    }

    if (resetPage) {
      this.currentPage = 1;
    }

    this.loadingService.showLoading();

    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("company-users-filter", JSON.stringify(this.searchForm.value));
    }

    const formValue = this.searchForm.value || {};
    
    let actionValue = null;
    if (formValue.action) {
      if (typeof formValue.action === 'object' && formValue.action.value) {
        actionValue = formValue.action.value;
      } else if (typeof formValue.action === 'string') {
        actionValue = formValue.action;
      }
    }
    
    const actionMapping: { [key: string]: string | null } = {
      'all': null,
      'active': 'active',
      'inactive': 'inactive',
      'reject': 'rejected',
      'rejected': 'rejected',
      'pending': 'pending',
      'deleted': 'deleted'
    };
    
    let mappedAction: string | null = null;
    if (actionValue) {
      if (actionValue === 'all') {
        mappedAction = null;
      } else if (actionMapping.hasOwnProperty(actionValue)) {
        mappedAction = actionMapping[actionValue];
      } else {
        mappedAction = actionValue;
      }
    }
    
    const formObject = {
      searchParameter: formValue.searchStr?.trim() || null,
      accessLevel: formValue.accessLevel?.companyRoleName === 'All' ? null : formValue.accessLevel?.companyRoleName || null,
      action: mappedAction,
      companyID: this.loginData.companyID,
      pageOffSet: this.currentPage,
      pageSize: this.rowPerpage,
    };

    this.companyService.getCompanyUsersListWithFilter(formObject)
      .pipe(
        retryWhen(errors =>
          errors.pipe(
            delayWhen(() => timer(500)),
            take(2)
          )
        ),
        catchError((error) => {
          this.loadingService.hideLoading();
          const errorMessage = sessionStorage.getItem('errorMassage') || 'Error loading user list.';
          this.toastService.add({
            severity: 'error',
            detail: errorMessage,
            summary: 'User list',
            life: 3000
          });
          return throwError(() => error);
        })
      )
      .subscribe((response: any) => {
        // Check if the response indicates failure (e.g., access denied)
        if (response && response.success === false) {
          this.loadingService.hideLoading();
          const errorMessage = response.message || 'User does not have access';
          this.toastService.add({
            severity: 'error',
            detail: errorMessage,
            summary: 'Access Denied',
            life: 3000
          });
          // Clear users array to show empty state
          this.users = [];
          this.totalRecord = 0;
          this.totalPages = 0;
          this.clearSelectedRoles();
          return;
        }

        let filteredUsers = response?.data?.companyUsers || [];     
        if (mappedAction) {
          filteredUsers = filteredUsers.filter((user: any) => {
            return this.matchesStatusFilter(user, mappedAction);
          });
        }
        this.users = filteredUsers.map((user: any) => ({
          ...user,
          accessLevel: this.getAccessLevelForSorting(user),
          status: this.getStatusForSorting(user)
        }));
        this.totalRecord = response?.data?.totalRecords || 0;
        this.totalPages = Math.ceil(this.totalRecord / this.rowPerpage);
        this.loadingService.hideLoading();

        this.clearSelectedRoles();
      });
  }

  private getAccessLevelForSorting(user: any): string {
    if (user?.userID > 0) {
      if (user?.companyUserRoles?.length > 0) {
        return user.companyUserRoles.map((role: any) => role.companyRoleName).join(', ');
      }
    } else {
      return user?.designation || '';
    }
    return user?.roleName || '';
  }

  private getStatusForSorting(user: any): string {
    if (user.isDeleted) return 'Deleted';
    if (user.isRejected) return 'Rejected';
    if (!user?.isApproved) return 'Pending Review';
    if (user?.isActive) return 'Active';
    return 'Inactive';
  }

  private matchesStatusFilter(user: any, statusFilter: string | null): boolean {
    if (!statusFilter) {
      return true;
    }
    switch (statusFilter) {
      case 'active':
        return user.isActive === true && 
               user.isApproved === true && 
               user.isRejected === false && 
               user.isDeleted === false;
      
      case 'inactive':
        return user.isActive === false && 
               user.isApproved === true && 
               user.isRejected === false && 
               user.isDeleted === false;
      
      case 'rejected':
        return user.isRejected === true;
      
      case 'pending':
        return user.isApproved === false && 
               user.isRejected === false && 
               user.isDeleted === false;
      
      case 'deleted':
        return user.isDeleted === true;
      
      default:
        return true;
    }
  }
  onRoleSelectionChange(userId: number, selectedRole: any) {
    this.selectedRoles[ userId ] = selectedRole;
  }

  needsRoleSelection(user: any): boolean {
    const isPendingApproval = !user?.isApproved && !user?.isRejected && !user?.isDeleted;

    const needsApproval = user?.invitationStatus === 'InvitationSent' ||
      user?.invitationStatus === 'Pending Review' ||
      (!user?.invitationStatus && !user?.isApproved);

    const hasNoRoles = !user?.companyUserRoles || user?.companyUserRoles.length === 0;

    const hasBasicRole = user?.roleName === 'USER' || user?.roleName === 'COMPANY_USER';

    const result = isPendingApproval && needsApproval && (hasNoRoles || hasBasicRole);

    return result;
  }

  getSelectedRole(userId: number): any {
    return this.selectedRoles[ userId ] || null;
  }

  canApproveUser(user: any): boolean {
    if (this.needsRoleSelection(user)) {
      const hasSelectedRole = this.selectedRoles[ user.userID ] !== undefined && this.selectedRoles[ user.userID ] !== null;
      return hasSelectedRole;
    }
    return true;
  }

  approveUser(index: any) {
    const user = this.users[ index ];

    if (this.needsRoleSelection(user) && !this.selectedRoles[ user.userID ]) {
      this.toastService.add({
        severity: 'error',
        summary: 'Role Required',
        detail: 'Please select a role before approving the user.',
        life: 3000
      });
      return;
    }

    this.loadingService.showLoading()
    let formObject = <any>{}
    formObject.email = user.email
    formObject.userID = user.userID
    formObject.action = "approve"
    formObject.modifiedBy = this.loginData.email

    if (this.selectedRoles[ user.userID ]) {
      formObject.roleId = this.selectedRoles[ user.userID ].companyRoleID;
      formObject.roleName = this.selectedRoles[ user.userID ].companyRoleName;
    }

    if (this.selectedRoles[ user.userID ]) {
      this.updateUserWithRole(user, formObject);
    } else {
      this.companyService.changeUserStatus(formObject).subscribe({
        next: (data: any) => {
          this.loadingService.hideLoading()
          if (this.selectedRoles[ user.userID ]) {
            delete this.selectedRoles[ user.userID ];
          }
          this.ngOnInit()
        },
        error: (err: any) => {
          this.loadingService.hideLoading()
          this.toastService.add({
            severity: 'error',
            summary: 'Approval Error',
            detail: this.userService.getErrorMassage(),
            life: 3000
          });
        }
      })
    }
  }

  updateUserWithRole(user: any, formObject: any) {
    const updatePayload = {
      companyUserActivitiesModel: [],
      companyRoleIDs: [ formObject.roleId ],
      firstName: user.firstName,
      lastName: user.lastName,
      userID: user.userID,
      status: true,
      modifiedBy: this.loginData.email,
      IsPrivilegeModified: true
    };

    this.companyService.updatecompanyuser(updatePayload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.approveUserAfterUpdate(user, formObject);
        } else {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Update Error',
            detail: 'Failed to update user with role assignment.',
            life: 3000
          });
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Update Error',
          detail: this.userService.getErrorMassage(),
          life: 3000
        });
      }
    });
  }

  approveUserAfterUpdate(user: any, formObject: any) {
    const approvePayload = {
      email: user.email,
      userID: user.userID,
      action: "approve",
      modifiedBy: this.loginData.email,
      roleId: formObject.roleId,
      roleName: formObject.roleName
    };

    this.companyService.changeUserStatus(approvePayload).subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading();
        if (this.selectedRoles[ user.userID ]) {
          delete this.selectedRoles[ user.userID ];
        }
        this.ngOnInit();
        this.toastService.add({
          severity: 'success',
          summary: 'Success - User Approval',
          detail: 'User successfully updated with role and approved!'
        });
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Approval Error',
          detail: this.userService.getErrorMassage(),
          life: 3000
        });
      }
    });
  }

  rejectUser(index: any) {
    this.loadingService.showLoading()

    let formObject = <any>{}
    const user = this.users[ index ]
    formObject.email = user.email
    formObject.userID = user.userID
    formObject.action = "reject"
    formObject.modifiedBy = this.loginData.email
    formObject.companyID = this.loginData.companyID
    formObject.roleName = 'USER'

    this.companyService.changeUserStatus(formObject).subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading()

        const user = this.users[ index ];
        if (this.selectedRoles[ user.userID ]) {
          delete this.selectedRoles[ user.userID ];
        }

        this.ngOnInit()
        this.toastService.add({
          severity: 'success',
          summary: 'User Rejected',
          detail: 'User has been rejected successfully.',
          life: 3000
        });
      },
      error: (err: any) => {
        this.loadingService.hideLoading()
        this.toastService.add({
          severity: 'error',
          summary: 'Rejection Error',
          detail: this.userService.getErrorMassage(),
          life: 3000
        });
      }
    })
  }

  removeUser(index: any) {
    this.loadingService.showLoading()
    let formObject = <any>{}
    formObject.email = this.users[ index ].email
    formObject.userID = this.users[ index ].userID
    formObject.action = "delete"
    formObject.modifiedBy = this.loginData.email

    this.companyService.changeUserStatus(formObject).subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading()
        this.ngOnInit()
      },
      error: (err: any) => {
        this.loadingService.hideLoading()

      }
    })
  }

  updateUser(index: any) {
    let temp = this.users[ index ]
    this.editUser = temp;
    this.editUserModal = true;
    this.showRoleError = false;
    this.selectedRoleId = null;

    this.loadingService.showLoading();
    this.companyService.getcompanyuserdetails(temp.userID).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.userData = res.data;
          this.clonedUserRoles = this.userData.companyUserRoles.map((item: any) => item.companyUserRoleID);
          this.userData.companyUserRoles = this.userData?.companyUserRoles?.map((e: any) => {
            return e?.companyUserRoleID
          });
          // Set the selected role ID for the dropdown - use the first role if available
          if (this.userData.companyUserRoles && this.userData.companyUserRoles.length > 0) {
            this.selectedRoleId = this.userData.companyUserRoles[ 0 ];
          }
          this.cloneRolePrevilage = this.userData.companyUserActivities.map((item: any) => ({
            featureID: item.featureID,
            companyActivityId: item.companyActivityId
          }));

          this.loadRolesAndPrivileges();
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error - User Update',
          detail: this.userService.getErrorMassage()
        });
      }
    });
  }


  updatePendingUsersCount() {
    this.pendingUsersCount = this.pendingUsers.length;
    this.pendingUsersCountDisplay = String(this.pendingUsersCount);
  }

  handleActionEvents(event: any) {
    if (event.action === 'REJECT') {
      this.displayActionModal = true;
    }

    if (event.action === 'EDIT') {
      this.editUserModal = true;
      this.editUser = event.data;
      this.editUserForm.patchValue({
        firstName: event.data.firstName ?? '',
        lastName: event.data.lastName ?? '',
        email: event.data.email ?? '',
        phone: event.data.phoneNumber ?? '',
        mobile: event.data.mobile ?? '',
        roleName: event.data.roleName ?? '',
        isActive: event.data.isActive ?? false
      });
      this.editUserForm.get('email')?.disable();
    }

    if (event.action === 'DELETE') {
      if (this.currentUser?.email === event.data.email) {
        alert('SORRY! YOU CANNOT DELETE YOURSELF 🙃');
      } else {
        this.editUser = event.data;
        this.deleteUserModal = true;
      }
    }
  }

  onUserDelete() {
    this.loadingService.showLoading()
    this.disableDelete = true
    let formObject = <any>{}
    if (this.toDeleteIndex > -1) {
      formObject.email = this.users[ this.toDeleteIndex ].email
      formObject.userID = this.users[ this.toDeleteIndex ].userID
    }
    else {
      this.disableDelete = false
      this.loadingService.hideLoading()

      return
    }
    formObject.action = "delete"
    formObject.modifiedBy = this.loginData.email
    this.deleteUserModal = false

    this.companyService.changeUserStatus(formObject).subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading()
        this.toDeleteIndex = -1
        this.disableDelete = false
        this.ngOnInit()
      },
      error: (err: any) => {
        this.toDeleteIndex = -1
        this.disableDelete = false
        this.loadingService.hideLoading()

      }
    })
  }

  toggleEditUserModal() {
    this.editUser = null;
    this.userData = null;
    this.clonedUserRoles = null;
    this.cloneRolePrevilage = null;
    this.featuresList = [];
    this.userRoleChanged = false;
    this.newUserPrivilege = null;
    this.showRoleError = false;
    this.selectedRoleId = null;
    this.editUserForm.reset();
    this.editUserModal = false;
  }

  toggleDeleteUserModal() {
    this.editUser = null;
    this.deleteUserModal = false;
  }

  showAssignRolePopup(user: any) {
    this.assignRole = {
      userId: user.userID,
      userName: user.firstName + ' ' + user.lastName,
      showPopup: true
    }
  }

  toggleAssignRolePopup() {
    this.assignRole.showPopup = false
  }

  updateRole() {
    this.assignRole.showPopup = false
  }

  deleteUser(index: any, isAdmin: any, user: any) {
    let message: string = '';
    let status: string = '';
    let loginData: any = this.userService.getLoginData()
    if (isAdmin) {
      this.toastService.add({
        severity: 'error',
        detail: 'Cannot deactivate admin user',
        summary: 'User status change',
        life: 3000
      });
      return
    }

    if (loginData.email == user?.email) {
      this.toastService.add({
        severity: 'error',
        detail: 'Cannot deactivate current logged user',
        summary: 'User status change',
        life: 3000
      });
      return
    }

    if (user.isActive) {
      this.confirmationMessage = 'Do you want to deactivate this user?'
      status = 'inactive'
    } else {
      this.confirmationMessage = 'Do you want to activate this user?'
      status = 'active'
    }
    this.confirmationService.confirm({
      message: this.confirmationMessage,
      header: 'Confirmation',
      accept: () => {
        this.loadingService.showLoading()
        this.changeUserStatus(user, status);
      },
      reject: () => {
      }
    })
  }

  onPageChange(page: number) {
    this.currentPage = page
    this.getCompanyUsers()
  }

  changeUserStatus(user: any, status: string) {
    let formObject = <any>{}
    formObject.email = user.email
    formObject.userID = user.userID
    formObject.action = status
    formObject.modifiedBy = this.loginData.email
    formObject.companyID = this.loginData.companyID
    formObject.roleName = user?.designation || user?.companyUserRoles[0]?.companyRoleName
    

    this.companyService.changeUserStatus(formObject).subscribe({
      next: (data: any) => {
        if (data.success) {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'success',
            detail: 'User successfully ' + `${status === 'active' ? 'activated' : 'deactivated'}.`,
            summary: 'User status change',
          });
          this.ngOnInit()
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          detail: this.userService.getErrorMassage(),
          summary: 'User status change',
        });
      }
    })
  }

  initFileUpload() {
    this.showFileUpload = true;
    this.fileSelected = false;
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files.length > 0) {
      this.fileSelected = true;
      const file = input.files[ 0 ];
      this.selectedFile = file;
    } else {
      this.fileSelected = false;
    }
  }
  finalResult: any

  get userListArray() {
    return this.userListForm.get('data') as FormArray
  }

  createUserListDaata(data?: any) {
    return new FormGroup({
      FirstName: new FormControl(data?.FirstName ? data?.FirstName : '', { validators: [ Validators.required ] }),
      LastName: new FormControl(data?.LastName ? data?.LastName : '', { validators: [ Validators.required ] }),
      Email: new FormControl(data?.Email ? data?.Email : '', { validators: [ Validators.required, Validators.pattern('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'), validateEmailWithTwoDotsMax ] }),
      UserType: new FormControl(data?.UserType ? data?.UserType : '', { validators: [ Validators.required ] }),
      remarks: new FormControl(data?.remarks ? data?.remarks : ''),
      InvitationFrom: new FormControl(data?.InvitationFrom ? data?.InvitationFrom : null),
      CompanyRoleIDs: new FormControl(data?.CompanyRoleIDs ? data?.CompanyRoleIDs : null, { validators: [ Validators.required ] })
    })
  }

  addKeyUserList(data?: any) {
    this.userListArray.push(this.createUserListDaata(data))
  }

  removekeyUserListData(index: any) {
    this.userListArray.removeAt(index)
  }

  async uploadClicked(dataSorted?: any) {
    this.loadingService.showLoading()
    if (!dataSorted) {
      this.showFileUpload = false;
      let temp = await this.readFile(this.selectedFile);
      this.finalResult = this.processExcelRetrievedData(temp)
    }

    if (this.finalResult.error) {
      this.toastService.add({
        severity: 'error',
        summary: 'Bulk upload error',
        detail: this.finalResult?.message
      });
      this.loadingService.hideLoading()
      return
    }
    if (this.finalResult.successData.length > 0) {

      let temp1 = JSON.parse(JSON.stringify(this.finalResult.successData))
      temp1 = temp1.map((e: any) => {
        let fo = { ...e }
        fo.CompanyRoleIDs = [ fo.CompanyRoleIDs ]
        return fo
      })

      this.companyService.checkForDuplicateUser(temp1).subscribe({
        next: (data: any) => {
          let temp = JSON.parse(JSON.stringify(this.finalResult.successData))
          this.finalResult.successData = []

          data.data.forEach((entry: any) => {
            const matchedEntry = temp.find((e: any) => e.Email === entry.email);
            if (entry.userExists) {
              let fo = { ...matchedEntry }
              fo.remarks = "User exist"
              this.finalResult.failureData.push(fo);
            } else {
              this.finalResult.successData.push(matchedEntry);
            }
          });

          if (this.finalResult.successData.length > 0) {
            let temp1 = JSON.parse(JSON.stringify(this.finalResult.successData))
            temp1 = temp1.map((e: any) => {
              let fo = { ...e }
              fo.CompanyRoleIDs = [ fo.CompanyRoleIDs ]
              return fo
            })
            this.companyService.bulkUploadNew(temp1).subscribe({
              next: (data: any) => {
                if (this.finalResult.failureData.length > 0) {
                  this.showBulkErrorReportTrue = true
                  this.failureData = this.finalResult.failureData
                  this.failureData.forEach((e: any) => {
                    this.addKeyUserList(e)
                  })
                }
                else {
                  this.ngOnInit();
                }
                this.toastService.add({
                  summary: 'Bulk Upload',
                  severity: 'success',
                  detail: data.message,
                });
                this.loadingService.hideLoading()
              }, error: (err: any) => {
                this.loadingService.hideLoading()
                this.toastService.add({
                  severity: 'error',
                  summary: 'Bulk upload error',
                  detail: 'Error uploading data'
                });
                this.showBulkErrorReportTrue = false
                this.ngOnInit();
              }
            })
          } else {
            this.failureData = this.finalResult.failureData
            this.failureData.forEach((e: any) => {
              this.addKeyUserList(e)
            })
            this.loadingService.hideLoading()
            setTimeout(() => {
              this.showBulkErrorReportTrue = true
            }, 200)
          }

        },
        error: (err: any) => {
          this.loadingService.hideLoading()
          this.toastService.add({
            severity: 'error',
            summary: 'Bulk upload error',
            detail: 'Error uploading data'
          });
        }
      })
    }
    else {
      setTimeout(() => {
        this.showBulkErrorReportTrue = true
      })
      this.failureData = this.finalResult.failureData
      this.failureData.forEach((e: any) => {
        this.addKeyUserList(e)
      })
      this.loadingService.hideLoading()
    }
  }

  closeBulkUpload() {
    this.showFileUpload = false
    this.userListArray.clear();
  }

  failureData: any
  showBulkErrorReportTrue = false

  readFile(file: File): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = reader.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[ 0 ];
        const worksheet = workbook.Sheets[ sheetName ];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { raw: true });
        resolve(jsonData);
      };
      reader.onerror = (error) => {
        reject(error);
      };
      reader.readAsBinaryString(file);
    });
  }

  convertJsonToFile(jsonData: any[], fileName: string) {
    let buffer: ArrayBuffer;
    let mimeType: string;
    const worksheet = XLSX.utils.json_to_sheet(jsonData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const blob = new Blob([ buffer ], { type: mimeType });
    const file = new File([ blob ], fileName + '.xlsx', { type: mimeType });
    return file;
  }

  convertJsonToCSV(jsonData: any[]): string {
    const header = Object.keys(jsonData[ 0 ]).join(',');
    const rows = jsonData.map(obj => Object.values(obj).join(',')).join('\n');
    return header + '\n' + rows;
  }

  closeErrorPopup() {
    this.showBulkErrorReportTrue = false
    this.userListArray.clear();
  }

  openAddUserDialog() {
    this.showAddUserDialog = true;
  }

  closeAddUserDialog() {
    this.showAddUserDialog = false;
  }

  onUserCreated() {
    this.closeAddUserDialog();
    this.getCompanyUsers();
  }

  loadRolesAndPrivileges() {
    this.companyService.getallrolesandprivilege(this.loginData.companyID).subscribe({
      next: (res: any) => {
        this.allRoles = res.data;
        // Ensure selectedRoleId is set after roles are loaded
        if (this.userData.companyUserRoles && this.userData.companyUserRoles.length > 0 && !this.selectedRoleId) {
          this.selectedRoleId = this.userData.companyUserRoles[ 0 ];
        }
        this.fetchPrivilegeList();
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error - User Update',
          detail: this.userService.getErrorMassage()
        });
      }
    });
  }

  fetchPrivilegeList() {
    this.loadingService.showLoading();
    this.companyService.getallcompanyfeaturesActivity().subscribe((e: any) => {
      this.featuresList = e.data;
      this.featuresList = this.featuresList.map((e: any) => {
        let fo = { ...e };
        fo.privilage = [];
        return fo;
      });

      if (!this.userData?.companyUserActivities || this.userData?.companyUserActivities?.length == 0) {
        let selectedRoles: any = [];
        this.userData?.companyUserRoles.forEach((id: any) => {
          let role = this.allRoles.find((e: any) => e?.companyRoleID === id);
          if (role) {
            selectedRoles.push(role);
          }
        });
        selectedRoles.forEach((e: any) => {
          e?.featurePrivilegeList.forEach((data: any) => {
            let ind = this.featuresList.findIndex((dat: any) => dat?.companyFeatureId == data?.featureID);
            if (ind != -1) {
              if (!this.featuresList[ ind ].privilage.includes(data.companyActivityId)) {
                this.featuresList[ ind ].privilage.push(data.companyActivityId);
              }
            }
          });
        });
      } else {
        this.userData?.companyUserActivities.forEach((e: any) => {
          let ind = this.featuresList.findIndex((dat: any) => dat?.companyFeatureId == e?.featureID);
          if (ind != -1) {
            if (!this.featuresList[ ind ].privilage.includes(e.companyActivityId)) {
              this.featuresList[ ind ].privilage.push(e.companyActivityId);
            }
          }
        });
      }
      this.loadingService.hideLoading();
    });
  }

  checkNoAccessTableData(e: any, val: any) {
    if (e?.itemValue?.companyActivityName == 'No Access') {
      val.privilage = [ e?.itemValue?.companyActivityId ];
    } else {
      let noAccessIndex = val.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'No Access');

      let createIndex: any;
      if (val?.companyFeatureName == 'Job Posting') {
        if (noAccessIndex !== -1) {
          noAccessIndex = val.featuresActivities[ noAccessIndex ]?.companyActivityId;
          val.privilage = val.privilage.filter((id: any) => id !== noAccessIndex);
        }
      }

      if (val?.companyFeatureName == 'User Management' || val?.companyFeatureName == 'Job Seeker Management ' || val?.companyFeatureName == 'Company Interview' || val?.companyFeatureName == 'Accounts/Billings') {
        createIndex = val.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'View');
      }

      if (val?.companyFeatureName == 'Interviewer Management') {
        createIndex = val.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'Freelancer');
      }
      const newActivityId = val.featuresActivities[ createIndex ].companyActivityId;
      if (!val.privilage.includes(newActivityId)) {
        val.privilage.push(newActivityId);
      }

      if (noAccessIndex !== -1) {
        noAccessIndex = val.featuresActivities[ noAccessIndex ]?.companyActivityId;
        val.privilage = val.privilage.filter((id: any) => id !== noAccessIndex);
      }
    }
  }

  onRoleDropdownChange(selectedRole: any) {
    if (selectedRole) {
      // Handle both object and ID cases
      const roleId = selectedRole.companyRoleID || selectedRole;
      this.selectedRoleId = roleId;

      // Check if role actually changed by comparing IDs
      const previousRoleId = this.clonedUserRoles && this.clonedUserRoles.length > 0 ? this.clonedUserRoles[ 0 ] : null;
      const roleIdChanged = previousRoleId !== null && Number(roleId) !== Number(previousRoleId);

      // If user had multiple roles and selected the same first role, preserve all original roles
      // Otherwise, replace with the newly selected role
      if (this.clonedUserRoles && this.clonedUserRoles.length > 1 && !roleIdChanged) {
        // User had multiple roles and selected the same first role - preserve all original roles
        this.userData.companyUserRoles = [ ...this.clonedUserRoles ];
        this.userRoleChanged = false;
      } else {
        // Single role or role changed - use the selected role
        this.userData.companyUserRoles = [ roleId ];
        this.userRoleChanged = roleIdChanged;
      }

      this.showRoleError = false;

      this.featuresList.forEach((e: any) => {
        e.privilage = [];
      });

      let selectedRoles: any = [];
      this.userData?.companyUserRoles.forEach((id: any) => {
        let role = this.allRoles.find((e: any) => e?.companyRoleID === id);
        if (role) {
          selectedRoles.push(role);
        }
      });
      selectedRoles.forEach((e: any) => {
        e?.featurePrivilegeList.forEach((data: any) => {
          let ind = this.featuresList.findIndex((dat: any) => dat?.companyFeatureId == data?.featureID);
          if (ind != -1) {
            if (!this.featuresList[ ind ].privilage.includes(data.companyActivityId)) {
              this.featuresList[ ind ].privilage.push(data.companyActivityId);
            }
          }
        });
      });

      this.featuresList.forEach((e: any) => {
        if (e?.privilage.length > 1) {
          let noaccessInd = e?.featuresActivities?.find((dat: any) => dat.companyActivityName == 'No Access');
          if (noaccessInd) {
            e.privilage = e.privilage.filter((daat: any) => {
              return daat != noaccessInd.companyActivityId;
            });
          }
        }
      });

      if (this.userRoleChanged) {
        this.newUserPrivilege = JSON.parse(JSON.stringify(this.getUserPrivilege()));
      }
    } else {
      // Only clear if explicitly null/undefined, not if same role is selected
      if (selectedRole === null || selectedRole === undefined) {
        this.userData.companyUserRoles = [];
        this.selectedRoleId = null;
        this.showRoleError = true;
      }
    }
  }

  onRoleClick(id: number) {
    this.userData.companyUserRoles = [ id ];

    if (this.clonedUserRoles?.length <= 1 ? (this.userData.companyUserRoles.length == 1 && this.userData.companyUserRoles[ 0 ] != this.clonedUserRoles[ 0 ]) : this.userData.companyUserRoles.length == 1) {
      this.userRoleChanged = true;
    } else {
      this.userRoleChanged = false;
    }

    this.featuresList.forEach((e: any) => {
      e.privilage = [];
    });

    let selectedRoles: any = [];
    this.userData?.companyUserRoles.forEach((id: any) => {
      let role = this.allRoles.find((e: any) => e?.companyRoleID === id);
      if (role) {
        selectedRoles.push(role);
      }
    });
    selectedRoles.forEach((e: any) => {
      e?.featurePrivilegeList.forEach((data: any) => {
        let ind = this.featuresList.findIndex((dat: any) => dat?.companyFeatureId == data?.featureID);
        if (ind != -1) {
          if (!this.featuresList[ ind ].privilage.includes(data.companyActivityId)) {
            this.featuresList[ ind ].privilage.push(data.companyActivityId);
          }
        }
      });
    });

    this.featuresList.forEach((e: any) => {
      if (e?.privilage.length > 1) {
        let noaccessInd = e?.featuresActivities?.find((dat: any) => dat.companyActivityName == 'No Access');
        if (noaccessInd) {
          e.privilage = e.privilage.filter((daat: any) => {
            return daat != noaccessInd.companyActivityId;
          });
        }
      }
    });

    if (this.userRoleChanged) {
      this.newUserPrivilege = JSON.parse(JSON.stringify(this.getUserPrivilege()));
    }
  }

  getUserPrivilege() {
    let temp: any = [];
    this.featuresList.forEach((e: any) => {
      if (e?.privilage.length > 0) {
        e?.privilage.forEach((innere: any) => {
          let fo: any = {};
          fo.featureID = e?.companyFeatureId;
          fo.companyActivityId = innere;
          temp.push(fo);
        });
      }
    });
    return temp;
  }

  compareData(arr1: any, arr2: any) {
    if (arr1.length !== arr2.length) {
      return false;
    }

    const sortedArr1 = arr1.slice().sort((a: any, b: any) =>
      JSON.stringify(a).localeCompare(JSON.stringify(b))
    );
    const sortedArr2 = arr2.slice().sort((a: any, b: any) =>
      JSON.stringify(a).localeCompare(JSON.stringify(b))
    );

    for (let i = 0; i < sortedArr1.length; i++) {
      if (JSON.stringify(sortedArr1[ i ]) !== JSON.stringify(sortedArr2[ i ])) {
        return false;
      }
    }

    return true;
  }

  showRoles(role: any) {
    if (this.userData.roleName == 'COMPANY_ADMIN') {
      return true;
    } else {
      if (role.companyRoleName == 'COMPANY ADMIN') {
        return false;
      } else return true;
    }
  }

  onUpdateUser() {
    if (!this.userData.companyUserRoles || this.userData.companyUserRoles.length < 1) {
      this.showRoleError = true;
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Update User',
        detail: 'Please select a role!'
      });
      return;
    }

    for (let e of this.featuresList) {
      if (e?.privilage.length === 0) {
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Update User',
          detail: 'Please enter all the fields!'
        });
        return;
      }
    }

    if (this.userData.firstName == '' || this.userData.lastName == '') {
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Update User',
        detail: 'Please enter all the fields!'
      });
      return;
    }

    let isValueChange: boolean = this.userData?.isPrivilegeModified ? true : false;

    if (!this.compareData(this.cloneRolePrevilage, this.getUserPrivilege()) || !this.compareData(this.clonedUserRoles, this.userData.companyUserRoles)) {
      isValueChange = !this?.userRoleChanged ? true : false;
      if (this.userRoleChanged) {
        if (!this.compareData(this.newUserPrivilege, this.getUserPrivilege())) {
          isValueChange = true;
        } else {
          isValueChange = false;
        }
      }
    }

    this.loadingService.showLoading();
    const payload = this.preparePayload(isValueChange);
    this.companyService.updatecompanyuser(payload).subscribe({
      next: (res: any) => {
        if (res.success) {
          if (!this.compareData(this.clonedUserRoles, this.userData.companyUserRoles)) {
            this.updateUserRoleName(payload.roleName);
          } else {
            this.finishUserUpdate();
          }
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error - User Update',
          detail: this.userService.getErrorMassage()
        });
      }
    });
  }

  updateUserRoleName(roleName: string) {
    const roleUpdatePayload = {
      email: this.userData.email,
      userID: this.userData.userID,
      action: "approve",
      modifiedBy: this.loginData.email,
      roleId: this.userData.companyUserRoles[ 0 ],
      roleName: roleName
    };

    this.companyService.changeUserStatus(roleUpdatePayload).subscribe({
      next: (data: any) => {
        if (!this.userData.isActive) {
          this.restoreInactiveStatus();
        } else {
          this.finishUserUpdate();
        }
      },
      error: (err: any) => {
        this.finishUserUpdate();
      }
    });
  }

  restoreInactiveStatus() {
    const statusPayload = {
      email: this.userData.email,
      userID: this.userData.userID,
      action: "inactive",
      modifiedBy: this.loginData.email
    };

    this.companyService.changeUserStatus(statusPayload).subscribe({
      next: (data: any) => {
        this.finishUserUpdate();
      },
      error: (err: any) => {
        this.finishUserUpdate();
      }
    });
  }

  finishUserUpdate() {
    this.loadingService.hideLoading();
    this.toggleEditUserModal();
    this.getCompanyUsers();

    // If updating own user, refresh localStorage with latest data
    if (this.loginData.email == this.userData?.email) {
      this.refreshLoginData();
    }

    setTimeout(() => {
      if (this.loginData.email != this.userData?.email) {
        this.toastService.add({
          severity: 'success',
          summary: 'Success - User Update',
          detail: 'User details successfully updated!'
        });
      }
      if (this.loginData.email == this.userData?.email) {
        this.toastService.add({
          severity: 'success',
          summary: 'Success - Privilege Update',
          detail: 'Please login again.'
        });
      }
    });

    if (this.loginData.email == this.userData?.email) {
      // Reload page after 2 seconds to refresh all permissions
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    }
  }

  /**
   * Refresh loginData in localStorage with latest data from backend
   */
  refreshLoginData() {
    this.companyService.getCompanyUser(this.loginData.userID).subscribe({
      next: (response: any) => {
        if (response.success && response.data) {
          // Update localStorage with fresh user data
          let storedData = JSON.parse(localStorage.getItem('loginData') || '{}');
          storedData.userType = response.data.userRoles || storedData.userType;
          storedData.userFeatureActivityDTOs = response.data.companyUserActivities || storedData.userFeatureActivityDTOs;
          localStorage.setItem('loginData', JSON.stringify(storedData));
        }
      },
      error: (err) => {
        // Silently fail - page will reload anyway
      }
    });
  }

  preparePayload(isValueChange: boolean) {
    let companyUserActivitiesModel = this.getUserPrivilege();
    let companyRoleIDs = this.userData.companyUserRoles;
    let firstName = this.userData.firstName;
    let lastName = this.userData.lastName;
    let userID = Number(this.editUser.userID);
    let status = this.userData.isActive;
    let modifiedBy = this.loginData.email;
    let IsPrivilegeModified = isValueChange;
    let roleName = null;
    if (companyRoleIDs && companyRoleIDs.length > 0) {
      const selectedRole = this.allRoles.find((role: any) => role.companyRoleID === companyRoleIDs[ 0 ]);
      if (selectedRole) {
        roleName = selectedRole.companyRoleName;
      }
    }

    return {
      companyUserActivitiesModel,
      companyRoleIDs,
      roleName,
      firstName,
      lastName,
      userID,
      status,
      modifiedBy,
      IsPrivilegeModified
    };
  }

  reUploadData() {
    this.userListForm.markAllAsTouched()
    if (this.userListForm.invalid) {
      this.toastService.add({
        severity: 'error',
        summary: 'Invalid data',
        detail: 'Please enter valid data.'
      });

      return
    }
    this.loadingService.showLoading()
    this.finalResult = this.processExcelRetrievedData(this.userListForm.value.data)
    this.userListArray.clear();
    this.showBulkErrorReportTrue = false
    this.uploadClicked(true)
  }

  processExcelRetrievedData(data: any): any {
    const result: any = { error: false, successData: [], failureData: [], message: '', total: 0 };
    const loginData: any = this.userService.getLoginData();
    const emailData = loginData.email.split('@');
    const mailFormat = emailData[ emailData.length - 1 ];
    const emailRegex = /^[a-zA-Z0-9._%+-]*[a-zA-Z0-9]+[._%+-]*@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (data.length > 100) {
      result.error = true;
      result.message = "Can only process 100 data at a time.";
    } else if (data.length == 100) {
      result.error = true;
      result.message = "Cannot upload empty file";
    }
    else {

      data = data.map((entry: any) => {
        const formattedEntry: any = { ...entry };
        formattedEntry.InvitationFrom = loginData.userID
        if (formattedEntry?.AccessLevel) {
          formattedEntry.UserType = formattedEntry?.AccessLevel
          formattedEntry.CompanyRoleIDs = formattedEntry?.CompanyRoleIDs ? formattedEntry?.CompanyRoleIDs : this.getRoleId(formattedEntry?.AccessLevel, 'id')
        }
        return formattedEntry
      })

      result.total = data.length
      const uniqueEmails = new Set();
      data.forEach((entry: any) => {
        const formattedEntry: any = { ...entry };
        if (!formattedEntry.UserType || !formattedEntry.FirstName || !formattedEntry.LastName || !formattedEntry.Email) {
          formattedEntry.remarks = "Required fields are missing.";
          result.failureData.push(formattedEntry);
        } else if (formattedEntry.FirstName.length < 3 || formattedEntry.LastName.length < 3) {
          formattedEntry.remarks = "First name and last name must be at least 3 characters long.";
          result.failureData.push(formattedEntry);
        } else if (!emailRegex.test(formattedEntry.Email)) {
          formattedEntry.remarks = "Invalid email address format.";
          result.failureData.push(formattedEntry);
        } else if (!formattedEntry.Email.endsWith(`@${mailFormat}`)) {
          formattedEntry.remarks = "Email must belong to the company domain.";
          result.failureData.push(formattedEntry);
        } else if (uniqueEmails.has(formattedEntry.Email)) {
          formattedEntry.remarks = "Duplicate email address.";
          result.failureData.push(formattedEntry);
        } else {
          uniqueEmails.add(formattedEntry.Email);
          result.successData.push(formattedEntry);
        }
      });
    }
    return result;
  }

  downloadCSVTemplate() {
    this.companyService.bulkuploadusertemplate(this.loginData.companyID).subscribe((data: any) => {
      if (data) {
        saveAs(data, 'bulk_upload_template.xlsx')
      }
    })
  }

  getRoleId(data: any, type: any) {
    let temp = JSON.parse(JSON.stringify(this.allRoles));
    temp = temp.filter((e: any) => {
      return type == 'id' ? e.companyRoleName == data : e?.companyRoleID == data
    })
    return type == 'id' ? temp[ 0 ]?.companyRoleID : temp[ 0 ]?.companyRoleName
  }

  handleNavigation(targetUrl: string): void {
    const allowedRoutes = [
      '/company/users',
    ];

    const isAllowed = allowedRoutes.some((route) =>
      targetUrl.startsWith(route)
    );

    if (!isAllowed) {
      localStorage.removeItem('company-users-filter');
    }
  }

  /**
   * Check if current logged-in user is Company Admin
   * Checks both userType and userRoles to handle backend inconsistency
   */
  isCurrentUserCompanyAdmin(): boolean {
    if (!this.loginData) return false;

    // Check userType (may be stale)
    const userTypeIsAdmin = this.loginData.userType?.[ 0 ]?.toUpperCase() === 'COMPANY_ADMIN';

    // Check userRoles (more reliable, updated by backend)
    const userRolesIsAdmin = this.loginData.userRoles?.[ 0 ]?.toUpperCase().replace(/\s+/g, '_') === 'COMPANY_ADMIN';

    return userTypeIsAdmin || userRolesIsAdmin;
  }

  ngOnDestroy() {
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
    if (this.obs) {
      this.obs.unsubscribe();
    }
    this.clearSelectedRoles();
  }
}
