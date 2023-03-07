import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';
@Component({
  selector: 'hb-view-candidate',
  templateUrl: './view-candidate.component.html',
  styleUrls: ['./view-candidate.component.scss']
})
export class ViewCandidateComponent {
  workpermit: any[] = [
    { permittype: 'Lorem ipsum dolor ', Country: 'USA', Expdate: '10/02/2025', Description: 'Lorem ipsum dolor Lorem ipsum dolor '},
    { permittype: 'Lorem ipsum dolor ', Country: 'USA', Expdate: '10/02/2025', Description: 'Lorem ipsum dolor Lorem ipsum dolor '},
  ];
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
  }
}
