import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-interviewer-basic-details',
  templateUrl: './interviewer-basic-details.component.html',
  styleUrls: ['./interviewer-basic-details.component.scss']
})
export class InterviewerBasicDetailsComponent {
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
  }
}
