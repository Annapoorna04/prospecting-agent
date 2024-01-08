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
import { an } from '@fullcalendar/core/internal-common';

@Component({
  selector: 'hb-company-users',
  templateUrl: './company-users.component.html',
  styleUrls: ['./company-users.component.scss']
})
export class CompanyUsersComponent {

  constructor(private companyService: CompanyService, private fb: FormBuilder, private store: Store<IAppState>,) { }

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

  roleList = [
    { name: 'Hiring Manager', value: 'Hiring Manager' },
    { name: 'Company Admin', value: 'Company Admin' },
    { name: 'Scheduling', value: 'Scheduling' },
    { name: 'Interviewer', value: 'Interviewer' },
    { name: 'User', value: 'User' },
    { name: 'Recruitment', value: 'Recruitment' }
  ]

  displayActionModal: boolean = false;

  // Edit User
  identityUserID: string | undefined = '';
  editUser: any | null = null;
  editUserModal: boolean = false;
  editUserForm!: FormGroup<IEditCompanyUserFormGroup>;
  isdCodes?: ICountry[] = [];
  assignRolePopup = false
  userRoles = userRoles;
  userTypes = [
    { userType: userRoleConstants.companyAdmin, role: 'Admin' },
    { userType: userRoleConstants.companyUser, role: 'User' }
  ];

  deleteUserModal: boolean = false;

  ngOnInit() {
    this.store.select(selectLoggedInUser).subscribe(user => {
      this.currentUser = user;
    });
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
    this.store.select(selectCurrentCompany).subscribe((response: ICompany | null) => {
      console.log('Current Company:', response);
      this.currentCompany = response;
      this.identityUserID = response?.identityUserID;
      this.getCompanyUsers();
    })
    this.store.select(selectMasterData).subscribe(masterData => {
      console.log('Master Data:', masterData);
      this.isdCodes = masterData?.countries?.filter(c => c.isActive)?.sort() ?? [];
      console.log('isdCodes', this.isdCodes);
      this.isdCodes.sort((a, b) => (a.isdCode ?? 0) - (b.isdCode ?? 0));
    });
  }

  getCompanyUsers() {
    if (this.currentCompany?.companyID) {
      this.companyService.getCompanyUsers(this.currentCompany?.companyID).subscribe(response => {
        console.log('Company Users Response:', response);
        this.approvedUsers = response.data.filter(d => d.isApproved);
        this.pendingUsers = response.data.filter(d => !d.isApproved);
        console.log('Pending Users List:', this.pendingUsers.length);
        this.updatePendingUsersCount();
      });
    }
  }

  updatePendingUsersCount() {
    this.pendingUsersCount = this.pendingUsers.length;
    this.pendingUsersCountDisplay = String(this.pendingUsersCount);
  }

  handleActionEvents(event: any) {
    console.log('Action Event from grid:', event);
    console.log('Current User:', this.currentUser);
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
      console.log('Update user response:', response);
      if (response.status === 'Success') {
        this.toggleEditUserModal();
        this.getCompanyUsers();
      }
    })
  }

  onUserDelete() {
    this.deleteUserModal = false
    return
    this.companyService.deleteCompanyUser(this.editUser?.userID).subscribe(response => {
      console.log('Delete user response:', response);
      if (response.status === 'Success') {
        this.toggleDeleteUserModal();
        this.getCompanyUsers();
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

  showAssignRolePopup() {
    this.assignRolePopup = true
  }

  toggleAssignRolePopup() {
    this.assignRolePopup = false
  }

  updateRole(){
    this.assignRolePopup = false
  }

  deleteUser()
  {
    this.deleteUserModal = true
  }
}
