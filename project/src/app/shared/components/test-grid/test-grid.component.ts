import { Component } from '@angular/core';

@Component({
  selector: 'hb-test-grid',
  templateUrl: './test-grid.component.html',
  styleUrls: ['./test-grid.component.scss']
})
export class TestGridComponent {
  gridData: any[] = [];
  gridColumns: any[] = [];
  gridActions: any[] = [];

  ngOnInit() {
    this.gridData = [
      { fullName: "Test Name", type: "Candidate", date: new Date(), revenue: Math.floor(Math.random() * 100000), status: "Active", active: true },
      { fullName: "One More", type: "Candidate", date: new Date(), revenue: Math.floor(Math.random() * 100000), status: "Active", active: false },
      { fullName: "Another One", type: "Candidate", date: new Date(), revenue: Math.floor(Math.random() * 100000), status: "Active", active: true },
      { fullName: "First Name", type: "Candidate", date: new Date(), revenue: Math.floor(Math.random() * 100000), status: "Active", active: true },
      { fullName: "Last Name", type: "Candidate", date: new Date(), revenue: Math.floor(Math.random() * 100000), status: "Active", active: false }
    ];

    this.gridColumns = [
      { title: 'Full Name', field: 'fullName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Type', field: 'type', sortable: true, filter: { type: 'dropdown', display: null, matchMode: 'equals', data: [{name: 'Candidate', value: 'Candidate'}, {name: 'Interviewer', value: 'Interviewer'}] } },
      { title: 'Date', field: 'date', sortable: true, pipe: {name: 'date', args: null} },
      { title: 'Revenue', field: 'revenue', sortable: true, pipe: {name: 'currency', args: 'USD'} },
      { title: 'Status', field: 'status', sortable: false, filter: { type: 'multiselect', display: null, matchMode: 'in', data: [{name: 'Active', value: 'Active'}, {name: 'InActive', value: 'InActive'}] } },
      { title: 'Active', field: 'active', sortable: true, filter: { type: 'boolean', display: null } }
    ];

    this.gridActions = [
      { text: 'View', action: 'view', icon: 'pi pi-eye', classList: 'hb-action-icon hb-view-action' },
      { text: 'View', action: 'view', icon: 'pi pi-file-edit', classList: 'hb-action-icon hb-edit-action' },
      { text: 'View', action: 'view', icon: 'pi pi-trash', classList: 'hb-action-icon hb-danger-action' }
    ];
  }

  onGridSelections(event: any) {
    console.log('E:', event);
  }

  handleRowSelection(event: any) {
    console.log('Row:', event);
  }

  handleActionEvents(event: { action: string, data: any }) {
    console.log(event);
  }
}
