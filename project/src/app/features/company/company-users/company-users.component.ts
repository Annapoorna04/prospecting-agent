import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { ICompanyUser, IEditCompanyUserFormGroup } from '../models/company.model';
import { CompanyService } from '../services/company.service';
import { ICompany } from '../../../core/interfaces/company';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { selectCurrentCompany } from '../../../core/store/company/company.selectors';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { roles, userRoles, userRoleConstants } from '../../../shared/constants/shared.constants';
import { ICountry } from '../../../shared/models/master-data.model';
import { MessageService, ConfirmationService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { Router } from '@angular/router';
import { Subscription, debounceTime } from 'rxjs';
import { UserService } from '../../../shared/services/user.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'hb-company-users',
  templateUrl: './company-users.component.html',
  styleUrls: ['./company-users.component.scss']
})
export class CompanyUsersComponent {

  loginData: any = localStorage.getItem('loginData')
  userUploadTemplate: string = '';

  constructor(
    private companyService: CompanyService,
    private fb: FormBuilder,
    private store: Store<IAppState>,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private router: Router,
    private confirmationService: ConfirmationService,
    private userService: UserService
  ) {
    this.loginData = JSON.parse(this.loginData),
    this.userUploadTemplate = environment.companyProfileImg + 'exceltemplate/bulk_upload_template.xlsx';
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
  clonedUsers: { [s: string]: any; } = {};
  users: any[] = []
  totalRecord: any = null
  currentPage: any = 1
  rowPerpage: any = 10

  roleList = [
    { name: 'Company Admin', value: 'COMPANY_ADMIN', checked: false },
    { name: 'HR Manager', value: 'HIRING_MANAGER', checked: false },
    { name: 'Internal Interviewer', value: 'INTERVIEWER_INTERNAL', checked: false },
  ]
  showRoleError = false;
  displayActionModal: boolean = false;

  // Edit User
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

  deleteUserModal: boolean = false;
  disableDelete: boolean = false;
  obs: Subscription = new Subscription;
  toDeleteIndex: number = -1;
  showFileUpload: boolean = false;
  fileSelected: boolean = false;
  selectedFile : any;
  ngOnInit() {

    this.gridColumns = [
      { title: 'Email', field: 'email', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Name', field: 'fullName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Mobile', field: 'mobile', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Access level', field: 'roleName', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: this.companyRoles.map(d => { return { name: d, value: d } }) } },
      { title: 'Active', field: 'isActive', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: [{ name: 'Active', value: 1 }, { name: 'Pending', value: 0 }] } },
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
      searchStr: [null],
      accessLevel: [null],
      action: [null],
      companyID: [this.loginData?.companyID],
    })
    this.getCompanyUsers()

    this.obs = this.searchForm.controls['searchStr'].valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        //console.log({ data: data });

        this.getCompanyUsers()
      });
  }

  roleChanged(roleValue: string, ev: any) {
    this.roleList.forEach(role => {
      if (role.value !== roleValue) {
        role.checked = false;
      } else {
        role.checked = ev.target.checked;
        //console.log('here', role)
        if (role.checked !== true) {
          this.showRoleError = true;
        } else {
          this.showRoleError = false;
        }
      }
    });
  }

  getCompanyUsers() {
    this.loadingService.showLoading()

    let formObject = <any>{}
    formObject.searchParameter = this.searchForm.value.searchStr ? this.searchForm.value.searchStr == '' ? null : this.searchForm.value.searchStr : null
    // formObject.searchParameter = null
    // formObject.accessLevel = this.searchForm.value.accessLevel ? this.searchForm.value.accessLevel : null
    formObject.accessLevel = null
    formObject.action = this.searchForm.value.action ? this.searchForm.value.action : null
    // formObject.action = null
    formObject.companyID = this.loginData?.companyID
    formObject.pageOffSet = this.currentPage
    formObject.pageSize = this.rowPerpage
    this.companyService.getCompanyUsersListWithFilter(formObject).subscribe((response: any) => {
      //console.log('Company Users Response:', response);
      this.users = response.data.companyUsers
      this.totalRecord = response.data.totalRecords
      //console.log(this.users)
      this.loadingService.hideLoading()

      // this.approvedUsers = response.filter((d: any) => d.isApproved);
      // this.pendingUsers = response.filter((d: any) => !d.isApproved);
      // //console.log('Pending Users List:', this.pendingUsers.length);
      // this.updatePendingUsersCount();
    });
  }

  approveUser(index: any) {
    this.loadingService.showLoading()
    let formObject = <any>{}
    formObject.email = this.users[index].email
    formObject.userID = this.users[index].userID
    formObject.action = "approve"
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

  rejectUser(index: any) {
    this.loadingService.showLoading()

    let formObject = <any>{}
    formObject.email = this.users[index].email
    formObject.userID = this.users[index].userID
    formObject.action = "reject"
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

  removeUser(index: any) {
    this.loadingService.showLoading()

    let formObject = <any>{}
    formObject.email = this.users[index].email
    formObject.userID = this.users[index].userID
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
    let temp = this.users[index]
    this.router.navigate([`/company/users/update-user/${temp.userID}`], {
      queryParams: {
        data: JSON.stringify(temp)
      },
    })
  }


  updatePendingUsersCount() {
    this.pendingUsersCount = this.pendingUsers.length;
    this.pendingUsersCountDisplay = String(this.pendingUsersCount);
  }

  handleActionEvents(event: any) {
    //console.log('Action Event from grid:', event);
    //console.log('Current User:', this.currentUser);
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

      // if ( this.currentUser?.email !== event.data.email ) {
      //   this.editUser = event.data;
      //   this.deleteUserModal = true;
      // }
    }
  }

  onUserUpdate() {
    const user = {
      identityUserID: this.identityUserID,
      userID: this.editUser?.userID,
      firstName: this.editUserForm.get('firstName')?.value,
      lastName: this.editUserForm.get('lastName')?.value,
      email: this.editUserForm.get('email')?.value,
      phone: this.editUserForm.get('phone')?.value,
      mobile: this.editUserForm.get('mobile')?.value,
      roleName: this.editUserForm.get('roleName')?.value,
      isActive: this.editUserForm.get('isActive')?.value,
    }

    this.companyService.updateCompanyUser(user).subscribe(response => {
      //console.log('Update user response:', response);
      if (response.status === 'Success') {
        this.toggleEditUserModal();
        this.getCompanyUsers();
      }
    })
  }

  onUserDelete() {
    this.loadingService.showLoading()
    this.disableDelete = true
    let formObject = <any>{}
    if (this.toDeleteIndex > -1) {
      formObject.email = this.users[this.toDeleteIndex].email
      formObject.userID = this.users[this.toDeleteIndex].userID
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
  customSort(event: any) {
    //console.log(event);
  }

  toggleEditUserModal() {
    this.editUser = null;
    this.editUserForm.reset();
    this.editUserModal = false;
  }

  toggleDeleteUserModal() {
    this.editUser = null;
    this.deleteUserModal = false;
  }

  showAssignRolePopup(user: any) {
    //console.log('here', user)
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
    // TODO call api to update role here
  }

  deleteUser(index: any, isAdmin: any, user: any) {
    console.log(user)
    let message: string = '';
    let status: string = '';
    if (isAdmin) {
      this.toastService.add({
        severity: 'error',
        detail: 'Cannot deactivate admin user',
        summary: 'User status change',
        life: 3000
      });
      return
    }
    if(user.isActive){
      message = 'Do you want to deactivate this user?'
      status = 'inactive'
    } else {
      message = 'Do you want to activate this user?'
      status = 'active'
    }
    this.confirmationService.confirm({
      message: message,
      header: 'Confirmation',
      icon: 'pi pi-info-circle',
      accept: () => {
        this.loadingService.showLoading()
        this.changeUserStatus(user, status);
      },
      reject: () => {
      }
    })
    // this.toDeleteIndex = index
    // this.deleteUserModal = true
  }

  onPageChange(e: any) {
    //console.log(e)
    this.currentPage = e.page + 1
    this.rowPerpage = e.rows
    this.getCompanyUsers()
  }

  changeUserStatus(user: any, status: string) {
    let formObject = <any>{}
    formObject.email = user.email
    formObject.userID = user.userID
    formObject.action = status
    formObject.modifiedBy = this.loginData.email

    this.companyService.changeUserStatus(formObject).subscribe({
      next: (data: any) => {
        console.log(data)
        if(data.success){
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

  initFileUpload(){
    this.showFileUpload = true;
    this.fileSelected = false;
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files.length > 0) {
      this.fileSelected = true;
      const file = input.files[0];
      this.selectedFile = file;
    } else {
      this.fileSelected = false;
    }
  }

  uploadClicked(){
    console.log('ya aaucha ta file', this.selectedFile);
    this.companyService.bulkUpload(this.loginData.userID, this.selectedFile).subscribe({
          next: (data: any) => {

              // console.log('response data',data);

              this.toastService.add({
                  summary: 'Bulk Upload',
                  severity: 'Success',
                  detail: data.message,
              });
              this.showFileUpload = false;
              this.ngOnInit();
          }, error: (err: any) => {
            // console.log('error hit',err);
              this.toastService.add({
                  summary: 'Bulk Upload',
                  severity: 'error',
                  detail: 'Error during bulk upload.',
              });
              this.showFileUpload = false;
              this.ngOnInit();
          }
      })
  }
}
