import { Component } from '@angular/core';
import { CalendarOptions } from '@fullcalendar/core'; // useful for typechecking
import dayGridPlugin from '@fullcalendar/daygrid';
import { environment } from 'src/environments/environment';




@Component({
  selector: 'hb-inperson-interview',
  templateUrl: './inperson-interview.component.html',
  styleUrls: ['./inperson-interview.component.scss']
})
export class InpersonInterviewComponent {
  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin]
  };

  visible!: boolean;
    showDialog() {
        this.visible = true;
    }
    images = {
      sucess: `${environment.imageSrc}/sucess-icon.png`,
    }
    
}
