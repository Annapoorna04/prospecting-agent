import { Component } from '@angular/core';
@Component({
  selector: 'hb-pending',
  templateUrl: './pending.component.html',
  styleUrls: ['./pending.component.scss']
})
export class PendingComponent {
  images = {
    pending: `/assets/app-images/pending.png`,
  }
}
