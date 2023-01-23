import { Component } from '@angular/core';

@Component({
  selector: 'hb-company-users',
  templateUrl: './company-users.component.html',
  styleUrls: ['./company-users.component.scss']
})
export class CompanyUsersComponent {
  users: any[] = [
    { user: 'syamini@scadea.com', department: 'Web Development', designation: 'UI Designer', role: 'Super Admin', status: 'Active', access: 'Full Access' },
    { user: 'syamini@scadea.com', department: 'Web Development', designation: 'UI Developer', role: 'Staff', status: 'Pending for Approval', access: '' }
  ];
}
