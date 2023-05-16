import { Component } from '@angular/core';


@Component({
  selector: 'hb-re-schedule-interview',
  templateUrl: './re-schedule-interview.component.html',
  styleUrls: ['./re-schedule-interview.component.scss']
})


export class ReScheduleInterviewComponent {
  scheduleinterview:string | undefined;
  interview: any[] = [
    { date:'11-03-2023',  fromtime: '10:00 - 11:00',  totime: '10:00 - 11:00', candidatename: 'Ashish Sam', department: 'CSE', jobtitle: 'Front End Developer', itype: 'Bot interview', istatus: 'Selected', location: 'Bangalore', interviewer: 'Balaji' },
    { date:'11-03-2023',  fromtime: '10:00 - 11:00',  totime: '10:00 - 11:00', candidatename: 'Kalpak', department: 'IT', jobtitle: 'Angular Developer', itype: 'Bot interview', istatus: 'Selected', location: 'Bangalore', interviewer: 'Balaji' },
  ];

  upcomming: any[] = [
    { date:'11-03-2023',  fromtime: '10:00 - 11:00',  totime: '10:00 - 11:00', candidatename: 'Ashish Sam', department: 'CSE', jobtitle: 'Front End Developer', itype: 'Bot interview', istatus: 'Selected', location: 'Bangalore', interviewer: 'Balaji' },
    { date:'11-03-2023',  fromtime: '10:00 - 11:00',  totime: '10:00 - 11:00', candidatename: 'Kalpak', department: 'IT', jobtitle: 'Angular Developer', itype: 'Bot interview', istatus: 'Selected', location: 'Bangalore', interviewer: 'Balaji' },
  ];

  pastinterview: any[] = [
    { date:'11-03-2023', fromtime: '11-03-2023', totime: '10:00 - 11:00',  candidatename: 'Ashish Sam', itype: 'Bot interview', istatus: 'Scheduleted' , location: 'Bangalore', result: 'Selected', eva: 'Submit', feedback: 'Add Feedback' },
    { date:'11-03-2023', fromtime: '11-03-2023', totime: '10:00 - 11:00',  candidatename: 'Ashish Sam', itype: 'Bot interview', istatus: 'Scheduleted' , location: 'Bangalore', result: 'Selected', eva: 'Submit', feedback: 'Add Feedback' },
    { date:'11-03-2023', fromtime: '11-03-2023', totime: '10:00 - 11:00',  candidatename: 'Ashish Sam', itype: 'Bot interview', istatus: 'Scheduleted' , location: 'Bangalore', result: 'Selected', eva: 'Submit', feedback: 'Add Feedback' },

  ];
}
