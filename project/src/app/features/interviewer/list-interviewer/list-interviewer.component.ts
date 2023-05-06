import { Component } from '@angular/core';
import { CalendarOptions } from '@fullcalendar/core'; // useful for typechecking
import dayGridPlugin from '@fullcalendar/daygrid';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-list-interviewer',
  templateUrl: './list-interviewer.component.html',
  styleUrls: ['./list-interviewer.component.scss']
})
export class ListInterviewerComponent {
  interviews: any[] = [
    { date: '12-09-2022', candidate: 'Syamini Venugopal', role: 'Ui Designer', Country: 'India', location: 'Bangalore', feedback: 'Yes' },
    { date: '12-09-2022', candidate: 'Kalpak Palekar', role: 'Sr. UI/Angular Developer', Country: 'USA', location: 'Hyderabad', feedback: 'Yes'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'No'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'Yes'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'Yes'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'No'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'Yes'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'No'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'No'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'Yes'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'Yes'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'Yes'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'No'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'Yes'},
    { date: '12-09-2022', candidate: 'Balaji Vishnubhotla', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad', feedback: 'Yes'}

  ];
  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin]
  };
  images = {
    cs: `${environment.imageSrc}/current-schedule.png`,
    ps: `${environment.imageSrc}/past-schedule.png`,   
    dt: `${environment.imageSrc}/date-time.png`, 
    tpayment: `${environment.imageSrc}/total-payment.png`, 
    emoney: `${environment.imageSrc}/expectingmoney.png`, 
    dpayment: `${environment.imageSrc}/duepayment.png`, 
    ptranscation: `${environment.imageSrc}/paytransaction.png`, 
  }
}
