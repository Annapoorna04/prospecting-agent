import { Component } from '@angular/core';
import { CalendarOptions } from '@fullcalendar/core'; // useful for typechecking
import dayGridPlugin from '@fullcalendar/daygrid';

@Component({
  selector: 'hb-interviewer-dashboard',
  templateUrl: './interviewer-dashboard.component.html',
  styleUrls: ['./interviewer-dashboard.component.scss']
})
export class InterviewerDashboardComponent {
  interviews: any[] = [
    { date: '12-09-2022', candidate: 'Syamini Venugopal', role: 'Ui Designer', Country: 'India', location: 'Bangalore' },
    { date: '12-09-2022', candidate: 'Kalpak Palekar', role: 'Sr. UI/Angular Developer', Country: 'USA', location: 'Hyderabad'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad'}

  ];
  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin]
  };
}
