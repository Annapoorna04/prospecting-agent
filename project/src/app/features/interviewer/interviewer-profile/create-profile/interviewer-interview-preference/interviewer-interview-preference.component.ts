import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';
@Component({
  selector: 'hb-interviewer-interview-preference',
  templateUrl: './interviewer-interview-preference.component.html',
  styleUrls: ['./interviewer-interview-preference.component.scss']
})
export class InterviewerInterviewPreferenceComponent {
  interview: string | undefined;
  images = {
    pi: `${environment.imageSrc}/pi.png`,
    oi: `${environment.imageSrc}/oi-2.png`,   
    bi: `${environment.imageSrc}/bi.png`, 
  }
}
