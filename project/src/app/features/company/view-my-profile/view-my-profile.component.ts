import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-view-my-profile',
  templateUrl: './view-my-profile.component.html',
  styleUrls: ['./view-my-profile.component.scss']
})
export class ViewMyProfileComponent {
  images = {
    user: `${environment.imageSrc}/userimage-new.png`,
  }
  visible!: boolean;

    showDialog() {
        this.visible = true;
    }
    closeModal() {
      
      this.visible = false;
    }
}
