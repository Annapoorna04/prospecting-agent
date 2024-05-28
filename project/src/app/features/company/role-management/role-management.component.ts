import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, FormBuilder, FormArray, FormControl, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { MessageService, ConfirmationService } from 'primeng/api';
import { Subscription, debounceTime } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ICompany } from '../../../core/interfaces/company';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { IAppState } from '../../../core/store/core.state';
import { roles, userRoles, userRoleConstants } from '../../../shared/constants/shared.constants';
import { ICountry } from '../../../shared/models/master-data.model';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { ICompanyUser, IEditCompanyUserFormGroup } from '../models/company.model';
import { CompanyService } from '../services/company.service';
import { Router } from '@angular/router';
import * as XLSX from 'xlsx';


@Component({
  selector: 'hb-role-management',
  templateUrl: './role-management.component.html',
  styleUrl: './role-management.component.scss'
})
export class RoleManagementComponent implements OnInit {

  dummyData = [
    {
      "name": "Role 1",
      "description": "Description of Role 1",
      "associatedUser": " 1",
      "jobPostAccessLabel": "UPDATE",
      "userManagementAccessLabel": "NoAccess",
      "userInterviewAccessLabel": "VIEW",
      "companyInterviewAccessLabel": "NoAccess",
      "accountAccessLabel": "UPDATE",
      "setAvailibilityAccessLabel": "NoAccess"
    },
    {
      "name": "Role 2",
      "description": "Description of Role 2",
      "associatedUser": " 2",
      "jobPostAccessLabel": "NoAccess",
      "userManagementAccessLabel": "UPDATE",
      "userInterviewAccessLabel": "UPDATE",
      "companyInterviewAccessLabel": "NoAccess",
      "accountAccessLabel": "VIEW",
      "setAvailibilityAccessLabel": "UPDATE"
    },
    {
      "name": "Role 3",
      "description": "Description of Role 3",
      "associatedUser": " 3",
      "jobPostAccessLabel": "NoAccess",
      "userManagementAccessLabel": "NoAccess",
      "userInterviewAccessLabel": "UPDATE",
      "companyInterviewAccessLabel": "UPDATE",
      "accountAccessLabel": "NoAccess",
      "setAvailibilityAccessLabel": "UPDATE"
    },
    {
      "name": "Role 4",
      "description": "Description of Role 4",
      "associatedUser": " 4",
      "jobPostAccessLabel": "UPDATE",
      "userManagementAccessLabel": "VIEW",
      "userInterviewAccessLabel": "NoAccess",
      "companyInterviewAccessLabel": "UPDATE",
      "accountAccessLabel": "UPDATE",
      "setAvailibilityAccessLabel": "VIEW"
    },
    {
      "name": "Role 5",
      "description": "Description of Role 5",
      "associatedUser": " 5",
      "jobPostAccessLabel": "VIEW",
      "userManagementAccessLabel": "UPDATE",
      "userInterviewAccessLabel": "NoAccess",
      "companyInterviewAccessLabel": "VIEW",
      "accountAccessLabel": "NoAccess",
      "setAvailibilityAccessLabel": "NoAccess"
    }
  ]



  loginData: any = localStorage.getItem('loginData')
  userUploadTemplate: string = '';

  rolePermissonForm: FormGroup = new FormGroup({})
  roleAddForm: FormGroup = new FormGroup({})

  constructor(
    private companyService: CompanyService,
    private store: Store<IAppState>,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private router: Router,
    private fb: FormBuilder,
    private confirmationService: ConfirmationService,
    private userService: UserService
  ) {
    this.loginData = JSON.parse(this.loginData),
      this.userUploadTemplate = environment.companyProfileImg + 'exceltemplate/bulk_upload_template.xlsx';

    this.rolePermissonForm = this.fb.group({
      data: new FormArray([])
    })

    this.roleAddForm = this.fb.group({
      name: new FormControl('', { validators: [Validators.required] }),
      description: new FormControl('', { validators: [Validators.required] }),
      jobPostAccessLabel: new FormControl('NoAccess', { validators: [Validators.required] }),
      userManagementAccessLabel: new FormControl('NoAccess', { validators: [Validators.required] }),
      userInterviewAccessLabel: new FormControl('NoAccess', { validators: [Validators.required] }),
      companyInterviewAccessLabel: new FormControl('NoAccess', { validators: [Validators.required] }),
      accountAccessLabel: new FormControl('NoAccess', { validators: [Validators.required] }),
      setAvailibilityAccessLabel: new FormControl('NoAccess', { validators: [Validators.required] }),
    })

    this.dummyData.forEach((e: any) => {
      this.addKeyUserList(e)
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
  roleAddPopup = false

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
  selectedFile: any;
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
        this.getCompanyUsers()
      });

  }


  getCompanyUsers() {
    this.loadingService.showLoading()

    let formObject = <any>{}
    formObject.searchParameter = this.searchForm.value.searchStr ? this.searchForm.value.searchStr == '' ? null : this.searchForm.value.searchStr : null
    formObject.accessLevel = null
    formObject.action = this.searchForm.value.action ? this.searchForm.value.action : null
    formObject.companyID = this.loginData?.companyID
    formObject.pageOffSet = this.currentPage
    formObject.pageSize = this.rowPerpage
    this.companyService.getCompanyUsersListWithFilter(formObject).subscribe((response: any) => {
      this.users = response.data.companyUsers
      this.totalRecord = response.data.totalRecords
      this.loadingService.hideLoading()
    });
  }



  customSort(event: any) {
    //console.log(event);
  }

  onPageChange(e: any) {
    //console.log(e)
    this.currentPage = e.page + 1
    this.rowPerpage = e.rows
    this.getCompanyUsers()
  }

  get rolePermissionArray() {
    return this.rolePermissonForm.get('data') as FormArray
  }

  accessLabelValueList = [
    { name: 'View', value: 'VIEW' },
    { name: 'Update', value: 'UPDATE' },
    { name: 'Update/Delete', value: 'Update/Delete' },
    { name: 'No Access', value: 'NoAccess' },
  ]

  createUserListDaata(data?: any) {
    return new FormGroup({
      name: new FormControl(data?.name ? data?.name : '', { validators: [Validators.required] }),
      description: new FormControl(data?.description ? data?.description : '', { validators: [Validators.required] }),
      associatedUser: new FormControl(data?.associatedUser ? data?.associatedUser : 0, { validators: [Validators.required] }),
      jobPostAccessLabel: new FormControl(data?.jobPostAccessLabel ? data?.jobPostAccessLabel : 'NoAccess', { validators: [Validators.required] }),
      userManagementAccessLabel: new FormControl(data?.userManagementAccessLabel ? data?.userManagementAccessLabel : 'NoAccess', { validators: [Validators.required] }),
      userInterviewAccessLabel: new FormControl(data?.userInterviewAccessLabel ? data?.userInterviewAccessLabel : 'NoAccess', { validators: [Validators.required] }),
      companyInterviewAccessLabel: new FormControl(data?.companyInterviewAccessLabel ? data?.companyInterviewAccessLabel : 'NoAccess', { validators: [Validators.required] }),
      accountAccessLabel: new FormControl(data?.accountAccessLabel ? data?.accountAccessLabel : 'NoAccess', { validators: [Validators.required] }),
      setAvailibilityAccessLabel: new FormControl(data?.setAvailibilityAccessLabel ? data?.setAvailibilityAccessLabel : 'NoAccess', { validators: [Validators.required] }),
    })
  }

  addKeyUserList(data?: any) {
    this.rolePermissionArray.push(this.createUserListDaata(data))
    console.log(this.rolePermissonForm.value);

  }

  removekeyUserListData(index: any) {
    this.rolePermissionArray.removeAt(index)
  }

  closeRoleAddPopup() {
    this.roleAddPopup = false
    this.roleAddForm.reset()
  }

  addRole() {
    this.roleAddForm.markAllAsTouched()
    if (this.roleAddForm.invalid) return
    this.roleAddPopup = false
    this.addKeyUserList(this.roleAddForm.value)
    this.roleAddForm.reset()
  }

}
