import { Component, Inject, PLATFORM_ID } from '@angular/core';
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
  styleUrls: ['./company-users.component.scss']
})
export class CompanyUsersComponent {

  loginData: any = localStorage.getItem('loginData')

  userListForm: FormGroup = new FormGroup({})
  public routerSubscription: Subscription | undefined;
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
  clonedUsers: { [s: string]: any; } = {};
  users: any[] = []
  totalRecord: any = null
  currentPage: any = 1
  rowPerpage: any = 10
  totalPages: number = 1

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

  deleteUserModal: boolean = false;
  disableDelete: boolean = false;
  obs: Subscription = new Subscription;
  toDeleteIndex: number = -1;
  showFileUpload: boolean = false;
  fileSelected: boolean = false;
  selectedFile: any;
  showAddUserDialog: boolean = false;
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

    if (isPlatformBrowser(this.platformId)) {
      const searchForm = localStorage.getItem("company-users-filter");
      if(searchForm){
      this.searchForm.setValue(JSON.parse(searchForm))
      }
    }
    this.getCompanyUsers()

    this.obs = this.searchForm.controls['searchStr'].valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        this.getCompanyUsers()
      });

    this.companyService.getallrolesandprivilege(this.loginData.companyID).subscribe({
      next: (res: any) => {
        this.allRoles = [
          { companyRoleName: 'All'},
          ...res.data
        ];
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


  getCompanyUsers() {
    if (!this.searchForm || !this.loginData?.companyID) {
      console.warn("Blocked getCompanyUsers - form or login data not ready.");
      return;
    }
  
    this.loadingService.showLoading();
  
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("company-users-filter", JSON.stringify(this.searchForm.value));
    }
  
    const formValue = this.searchForm.value || {};
    const formObject = {
      searchParameter: formValue.searchStr?.trim() || null,
      accessLevel: formValue.accessLevel === 'All' ? null : formValue.accessLevel || null,
      action: formValue.action === 'all' ? null : formValue.action || null,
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
        this.users = (response?.data?.companyUsers || []).map((user: any) => ({
          ...user,
          accessLevel: this.getAccessLevelForSorting(user),
          status: this.getStatusForSorting(user)
        }));
        this.totalRecord = response?.data?.totalRecords || 0;
        this.totalPages = Math.ceil(this.totalRecord / this.rowPerpage);
        this.loadingService.hideLoading();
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
    this.router.navigate([`/company/users/update-user/${temp.userID}`])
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
    let loginData:any = this.userService.getLoginData()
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
      const file = input.files[0];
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
      FirstName: new FormControl(data?.FirstName ? data?.FirstName : '', { validators: [Validators.required] }),
      LastName: new FormControl(data?.LastName ? data?.LastName : '', { validators: [Validators.required] }),
      Email: new FormControl(data?.Email ? data?.Email : '', { validators: [Validators.required,Validators.pattern('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'), validateEmailWithTwoDotsMax] }),
      UserType: new FormControl(data?.UserType ? data?.UserType : '', { validators: [Validators.required] }),
      remarks: new FormControl(data?.remarks ? data?.remarks : ''),
      InvitationFrom: new FormControl(data?.InvitationFrom ? data?.InvitationFrom : null),
      CompanyRoleIDs: new FormControl(data?.CompanyRoleIDs ? data?.CompanyRoleIDs : null, { validators: [Validators.required] })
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
        fo.CompanyRoleIDs = [fo.CompanyRoleIDs]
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
              fo.CompanyRoleIDs = [fo.CompanyRoleIDs]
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
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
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
    const blob = new Blob([buffer], { type: mimeType });
    const file = new File([blob], fileName + '.xlsx', { type: mimeType });
    return file;
  }

  convertJsonToCSV(jsonData: any[]): string {
    const header = Object.keys(jsonData[0]).join(',');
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
    this.getCompanyUsers(); // Refresh the user list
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
    const mailFormat = emailData[emailData.length - 1];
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
      const uniqueEmails = new Set(); // Set to store unique email addresses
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
    return type == 'id' ? temp[0]?.companyRoleID : temp[0]?.companyRoleName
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
}
