import { Component } from '@angular/core';

@Component({
  selector: 'hb-view-company-profile',
  templateUrl: './view-company-profile.component.html',
  styleUrls: ['./view-company-profile.component.scss']
})
export class ViewCompanyProfileComponent {
  display: boolean = false;
  basicDetailsModalDisplay: boolean = false;
  accountDetailsModalDisplay: boolean = false;
  additionalDetailsModalDisplay: boolean = false;
  showBasicDetailsModal() {
    this.basicDetailsModalDisplay = true;
  }

  showAccountDetailsModal() {
    this.accountDetailsModalDisplay = true;
  }
  showAdditionalDetailsModal(){
    this.additionalDetailsModalDisplay = true;
  }
}
