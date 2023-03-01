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
      { title: 'Email', field: 'email', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Name', field: 'name', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Mob No', field: 'mobno', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Access', field: 'access' },
      { title: 'Active', field: 'active', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: [{name: 'Candidate', value: 'Candidate'}, {name: 'Staff', value: 'Staff'}] } },
    ];
  }

  handleActionEvents(event: any) {
    console.log('Action Event from grid:', event);
  }
}
