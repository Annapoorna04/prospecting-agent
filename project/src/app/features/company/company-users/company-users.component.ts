import { Component } from '@angular/core';
import { CompanyUser } from 'src/app/core/interfaces/company-user';
import { UserService } from 'src/app/shared/services/user.service';

@Component({
  selector: 'hb-company-users',
  templateUrl: './company-users.component.html',
  styleUrls: ['./company-users.component.scss']
})
export class CompanyUsersComponent {
  
  constructor(private userService: UserService) {}

  users: CompanyUser[] = [];
  gridColumns: any = [];
  clonedUsers: { [s: string]: any; } = {};

  ngOnInit() {
    this.users = this.userService.getCompanyUsers();
    console.log('Users:', this.users);
    this.gridColumns = [
      { title: 'User', field: 'email', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Department', field: 'department', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Designation', field: 'designation', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Role', field: 'role', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: [{name: 'Candidate', value: 'Candidate'}, {name: 'Staff', value: 'Staff'}] } },
      { title: 'Status', field: 'status', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: [{name: 'Active', value: 'Active'}, {name: 'Pending', value: 'Pending'}, {name: 'InActive', value: 'InActive'}] } },
      { title: 'Access', field: 'access' }
    ];
  }

  handleActionEvents(event: any) {
    console.log('Action Event from grid:', event);
  }
}
