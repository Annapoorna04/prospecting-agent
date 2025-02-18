import { Component } from '@angular/core';
@Component({
  selector: 'hb-permission-denied',
  templateUrl: './permission-denied.component.html',
  styleUrls: ['./permission-denied.component.scss']
})
export class PermissionDeniedComponent {
  images = {
    denied: `/assets/app-images/permission-denied.jpg`,
  }
}
