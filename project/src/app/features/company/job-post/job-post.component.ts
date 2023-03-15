import { Component } from '@angular/core';
import { CompanyService } from '../services/company.service';
@Component({
  selector: 'hb-job-post',
  templateUrl: './job-post.component.html',
  styleUrls: ['./job-post.component.scss']
})
export class JobPostComponent {
  constructor(private companyService: CompanyService) {}

  items:any = [];
  gridColumns: any = [];

  displayActionModal: boolean = false;

  ngOnInit() {
 
    this.items = [
      {label: 'Bot interview', icon: 'pi pi-android',url: ''},
      {label: 'Virtual interview', icon: 'pi pi-desktop',url: ''},
      {label: 'In-peron interview', icon: 'pi pi-users', url: ''},
  ];
    this.gridColumns = [
      { title: 'Job ID', field: 'email', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Job title', field: 'lastName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Job type', field: 'mobile', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Skills', field: 'accesslevel', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', } },
      { title: 'Location', field: 'isActive', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: [{name: 'Active', value: 1}, {name: 'Pending', value: 0}] } },
    ];

  
  }
  handleActionEvents(event: any) {
    console.log('Action Event from grid:', event);
    if ( event.action === 'REJECT' ) {
      this.displayActionModal = true;
    }
  }
  
}
