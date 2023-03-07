import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-interviewer-profile-view',
  templateUrl: './interviewer-profile-view.component.html',
  styleUrls: ['./interviewer-profile-view.component.scss']
})
export class ViewInterviewerProfileComponent {
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
  }
}
