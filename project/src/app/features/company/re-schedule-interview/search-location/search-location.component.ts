import { Component } from '@angular/core';
import { CalendarOptions } from '@fullcalendar/core'; // useful for typechecking
import dayGridPlugin from '@fullcalendar/daygrid';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-search-location',
  templateUrl: './search-location.component.html',
  styleUrls: ['./search-location.component.scss']
})
export class SearchLocationComponent {
  visible!: boolean;
  showDialog() {
      this.visible = true;
  }
  visibles!: boolean;
  showSucess() {
    this.visibles = true;
}
  interviews: any[] = [
    { date: '12-09-2022', candidate: 'Board room 1', role: 'Ui Designer', Country: 'India', location: 'Bangalore' },
    { date: '12-09-2022', candidate: 'Board room 1', role: 'Sr. UI/Angular Developer', Country: 'USA', location: 'Hyderabad'},
    { date: '12-09-2022', candidate: 'Board room 1', role: 'Ui Designer', Country: 'Canada', location: 'Hyderabad'}

  ];
  date: string = '';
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
   imagess = {
    userimg: `${environment.imageSrc}/Ellipse%2017.png`,
    sucess: `${environment.imageSrc}/sucess-icon.png`,
  }

}
