import { Component } from '@angular/core';

@Component({
  selector: 'hb-manage-interviews',
  templateUrl: './manage-interviews.component.html',
  styleUrls: ['./manage-interviews.component.scss']
})
export class ManageInterviewsComponent {
  scheduleinterview:string | undefined;
  interview: any[] = [
    { Candidatename:'Syamini Venugopal', date: '11-03-2023', time: '10:00 - 11:00',  itype: 'Bot interview', status: 'Scheduled', interviewer: 'Balaji, Jhelum Bhasu...' },
    { Candidatename:'Kalpak p', date: '15-03-2023', time: '20:00 - 21:00', itype: 'Online Interview', status: 'Canceled', interviewer: 'Balaji, Jhelum Bhasu...' }
  ];

  pastinterview: any[] = [
    { Candidatename:'Syamini Venugopal', date: '11-03-2023', time: '10:00 - 11:00',  itype: 'Bot interview', Result: 'Selected', Feedback: 'Add Feedback' },
    { Candidatename:'Kalpak p', date: '15-03-2023', time: '20:00 - 21:00', itype: 'Online Interview', Result: 'Rejected', Feedback: 'View Feedback' },
    { Candidatename:'Kalpak p', date: '15-03-2023', time: '20:00 - 21:00', itype: 'Online Interview', Result: 'OnHold', Feedback: 'View Feedback' }

  ];
}
