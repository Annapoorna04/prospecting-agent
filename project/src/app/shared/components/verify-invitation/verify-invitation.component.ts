import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { invitationStatus } from '../../constants/shared.constants';
import { CommonService } from '../../services/common.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'hb-verify-invitation',
  templateUrl: './verify-invitation.component.html',
  styleUrls: ['./verify-invitation.component.scss']
})
export class InvitationVerificationComponent {
  images = {
    pending: `${environment.imageSrc}/pending.png`,
  }

  constructor(private route: ActivatedRoute, private commonService: CommonService, private router: Router) {}

  ngOnInit() {
    this.commonService.validateInvitation({
      ciID: Number(this.route.snapshot.queryParams['ciid']),
      iid: Number(this.route.snapshot.queryParams['iid']),
      cid: Number(this.route.snapshot.queryParams['cid'])
    }).subscribe(response => {
      //console.log('Validate Invitation Response:', response.invitation);
      if ( response.invitation.status === invitationStatus.expired ) this.router.navigate(['expired'], { queryParams: {
        ciID: this.route.snapshot.queryParams['ciid'],
        iid: this.route.snapshot.queryParams['iid'],
        cid: this.route.snapshot.queryParams['cid']
      } });

      if ( response.invitation.status === invitationStatus.consumed ) this.router.navigate(['signup', 'candidate'], { queryParams: {
        ciID: this.route.snapshot.queryParams['ciid'],
        iid: this.route.snapshot.queryParams['iid'],
        cid: this.route.snapshot.queryParams['cid'],
        email: response.invitation.email,
        firstName: response.invitation.firstName,
        lastName: response.invitation.lastName,
        userType: response.invitation.userType
      } });
    })
  }
}
