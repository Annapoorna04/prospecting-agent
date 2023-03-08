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
  approvedgridActions: any[] = [];
  pendinggridActions: any[] = [];
  companyRoles = roles.company.filter(d => d !== 'SUPER_ADMIN');

  gridColumns: any = [];
  clonedUsers: { [s: string]: any; } = {};

  displayActionModal: boolean = false;

  ngOnInit() {
    this.companyService.getCompanyUsers().subscribe(response => {
      console.log('Company Users Response:', response);
      this.approvedUsers = response.filter(d => d.isApproved);
      this.pendingUsers = response.filter(d => !d.isApproved);
    });

    this.gridColumns = [
      { title: 'Email', field: 'email', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Name', field: 'lastName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Mob No', field: 'mobile', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Access level', field: 'accesslevel', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: this.companyRoles.map(d => { return {name: d, value: d} }) } },
      { title: 'Active', field: 'isActive', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: [{name: 'Active', value: 1}, {name: 'Pending', value: 0}] } },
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
  }

  handleActionEvents(event: any) {
    console.log('Action Event from grid:', event);
    if ( event.action === 'REJECT' ) {
      this.displayActionModal = true;
    }
  }
}
