import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';
@Component({
  selector: 'hb-view-profile',
  templateUrl: './view-profile.component.html',
  styleUrls: ['./view-profile.component.scss']
})
export class ViewProfileComponent {
  workpermit: any[] = [
    { permittype: 'Lorem ipsum dolor ', Country: 'USA', Expdate: '10/02/2025', Description: 'Lorem ipsum dolor Lorem ipsum dolor '},
    { permittype: 'Lorem ipsum dolor ', Country: 'USA', Expdate: '10/02/2025', Description: 'Lorem ipsum dolor Lorem ipsum dolor '},
  ];
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
  }
}
