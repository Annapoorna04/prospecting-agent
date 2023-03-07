import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-expired',
  templateUrl: './expired.component.html',
  styleUrls: ['./expired.component.scss']
})
export class ExpiredComponent {
  images = {
    expired: `${environment.imageSrc}/expired.png`,
  }
}
