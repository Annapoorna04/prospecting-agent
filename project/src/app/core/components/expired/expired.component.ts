import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonService } from 'src/app/shared/services/common.service';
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

  ciID = null;
  iid = null;
  cid = null;
  invitationSent = false;

  constructor(private route: ActivatedRoute, private commonService: CommonService, private router: Router) {}

  ngOnInit() {
    this.ciID = this.route.snapshot.queryParams['ciID'];
    this.iid = this.route.snapshot.queryParams['iid'];
    this.cid = this.route.snapshot.queryParams['cid'];
    console.log('Route:', this.route);
    console.log(`ciid: ${this.ciID}, iiid: ${this.iid}, cid: ${this.cid}`);
  }

  resend() {
    this.commonService.reinviteCandidate({ciId: this.ciID, iid: this.iid, cid: this.cid}).subscribe(response => {
      console.log('Resend Invite Response:', response);
      if ( response.status === 'Success' ) {
        this.invitationSent = true;
        this.router.navigate(['verify-email']);
      }
    })
  }
}
