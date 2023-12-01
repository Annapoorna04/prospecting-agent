import { Component } from '@angular/core';
import { environment } from '../../../../environments/environment';
@Component({
  selector: 'hb-pending',
  templateUrl: './pending.component.html',
  styleUrls: ['./pending.component.scss']
})
export class PendingComponent {
  images = {
    pending: `${environment.imageSrc}/pending.png`,
  }
}
