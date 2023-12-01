import { Component } from '@angular/core';
import { environment } from '../../../../environments/environment';
@Component({
  selector: 'hb-permission-denied',
  templateUrl: './permission-denied.component.html',
  styleUrls: ['./permission-denied.component.scss']
})
export class PermissionDeniedComponent {
  images = {
    denied: `${environment.imageSrc}/permission-denied.jpg`,
  }
}
