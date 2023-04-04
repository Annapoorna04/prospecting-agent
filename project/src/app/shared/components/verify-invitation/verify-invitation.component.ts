import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from 'src/environments/environment';
import { CommonService } from '../../services/common.service';

@Component({
  selector: 'hb-verify-invitation',
  templateUrl: './verify-invitation.component.html',
  styleUrls: ['./verify-invitation.component.scss']
})
export class InvitationVerificationComponent {
  images = {
    pending: `${environment.imageSrc}/pending.png`,
  }
  ciID = null;
  iid = null;
  cid = null;

  constructor(private route: ActivatedRoute, private commonService: CommonService, private router: Router) {}

  ngOnInit() {
    this.ciID = this.route.snapshot.queryParams['ciid'];
    this.iid = this.route.snapshot.queryParams['iid'];
    this.cid = this.route.snapshot.queryParams['cid'];
    console.log('Route:', this.route);
    console.log(`ciid: ${this.ciID}, iiid: ${this.iid}, cid: ${this.cid}`);
    this.commonService.validateInvitation({ciID: Number(this.ciID), iid: Number(this.iid), cid: Number(this.cid)}).subscribe(response => {
      console.log('Validate Invitation Response:', response.invitation.status);
      if ( response.invitation.status === 'Expired' ) this.router.navigate(['expired'], { queryParams: {ciID: this.ciID, iid: this.iid, cid: this.cid} });

      if ( response.invitation.status === 'Consumed' ) this.router.navigate(['verified']);
    })
  }
}
