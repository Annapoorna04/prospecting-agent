import { Component } from '@angular/core';
import { roles } from 'src/app/shared/constants/shared.constants';
import { ICompanyUser } from '../models/company.model';
import { CompanyService } from '../services/company.service';

@Component({
  selector: 'hb-company-users',
  templateUrl: './company-users.component.html',
  styleUrls: ['./company-users.component.scss']
})
export class CompanyUsersComponent {
  
  constructor(private companyService: CompanyService) {}

  approvedUsers: ICompanyUser[] = [];
  pendingUsers: ICompanyUser[] = [];
  companyRoles = roles.company.filter(d => d !== 'SUPER_ADMIN');

  gridColumns: any = [];
  clonedUsers: { [s: string]: any; } = {};

  ngOnInit() {
    this.companyService.getCompanyUsers().subscribe(response => {
      console.log('Company Users Response:', response);
      this.approvedUsers = response.filter(d => d.isApproved);
      this.pendingUsers = response.filter(d => !d.isApproved);
    });

    this.gridColumns = [
      { title: 'First Name', field: 'firstName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Last Name', field: 'lastName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Email', field: 'email', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Mob No', field: 'mobile', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Role', field: 'roleName', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: this.companyRoles.map(d => { return {name: d, value: d} }) } },
      { title: 'Active', field: 'isActive', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: [{name: 'Active', value: 1}, {name: 'Pending', value: 0}] } },
    ];
  }

  handleActionEvents(event: any) {
    console.log('Action Event from grid:', event);
  }
}
