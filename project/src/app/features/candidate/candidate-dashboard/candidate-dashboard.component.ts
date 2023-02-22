import { Component } from '@angular/core';

@Component({
  selector: 'hb-candidate-dashboard',
  templateUrl: './candidate-dashboard.component.html',
  styleUrls: ['./candidate-dashboard.component.scss']
})
export class CandidateDashboardComponent {
 feedback: any[] = [
    { date: '12-09-2022', company: 'Scdea Solutions Inc.', role: 'Ui Designer', itype: 'Online interview', status: 'Selected', location: 'Bangalore',action:'Send Feedback' },
    { date: '12-09-2022', company: 'TCS.', role: 'Ui Designer', itype: 'Bot interview', status: 'Rejected', location: 'Hyderabad',action:'View Feedback' },
    { date: '12-09-2022', company: 'Infosys.', role: 'Ui Designer', itype: 'Bot interview', status: 'OnHold', location: 'Hyderabad',action:'Update Feedback' }

  ];
}
