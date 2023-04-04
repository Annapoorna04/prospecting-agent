import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { Store } from '@ngrx/store';
import { ICompany } from 'src/app/core/interfaces/company';
import { selectCurrentCompany } from 'src/app/core/store/company/company.selectors';
import { IAppState } from 'src/app/core/store/core.state';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { roles, userRoles } from 'src/app/shared/constants/shared.constants';
import { ICountry } from 'src/app/shared/models/master-data.model';
import { ICompanyUser, IEditCompanyUserFormGroup } from '../models/company.model';
import { CompanyService } from '../services/company.service';

@Component({
  selector: 'hb-company-users',
  templateUrl: './company-users.component.html',
  styleUrls: ['./company-users.component.scss']
})
export class CompanyUsersComponent {

  constructor(private companyService: CompanyService, private fb: FormBuilder, private store: Store<IAppState>,) { }

  approvedUsers: ICompanyUser[] = [];
  pendingUsers: ICompanyUser[] = [];
  approvedgridActions: any[] = [];
  pendinggridActions: any[] = [];
  companyRoles = roles.company.filter(d => d !== 'SUPER_ADMIN');
  currentCompany!: ICompany | null;
  gridColumns: any = [];
  clonedUsers: { [s: string]: any; } = {};

  displayActionModal: boolean = false;

  // Edit User
  identityUserID: string | undefined = '';
  editUser: any | null = null;
  editUserModal: boolean = false;
  editUserForm!: FormGroup<IEditCompanyUserFormGroup>;
  isdCodes?: ICountry[] = [];
  userRoles = userRoles;

  deleteUserModal: boolean = false;

  ngOnInit() {
    this.gridColumns = [
      { title: 'Email', field: 'email', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'FName', field: 'firstName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'LName', field: 'lastName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Mob No', field: 'mobile', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Access level', field: 'accesslevel', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: this.companyRoles.map(d => { return { name: d, value: d } }) } },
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
        this.approvedUsers = response.filter(d => d.isApproved);
        this.pendingUsers = response.filter(d => !d.isApproved);
      });
    }
  }

  handleActionEvents(event: any) {
    console.log('Action Event from grid:', event);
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
    }

    if (event.action === 'DELETE') {
      this.editUser = event.data;
      this.deleteUserModal = true;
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
}
