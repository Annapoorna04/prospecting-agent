import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';
@Component({
  selector: 'hb-candidate-basic-details',
  templateUrl: './candidate-basic-details.component.html',
  styleUrls: ['./candidate-basic-details.component.scss']
})
export class CandidateBasicDetailsComponent {
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
  }
}
