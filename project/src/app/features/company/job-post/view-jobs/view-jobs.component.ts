import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';
@Component({
  selector: 'hb-view-jobs',
  templateUrl: './view-jobs.component.html',
  styleUrls: ['./view-jobs.component.scss']
})
export class ViewJobsComponent {
  display: boolean = false;
  mainModal:boolean=false;
  showmainModal() {
    this.mainModal = true;
}
  showDialog() {
      this.display = true;
  }
}
