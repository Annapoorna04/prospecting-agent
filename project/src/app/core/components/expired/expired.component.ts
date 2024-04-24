import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { environment } from '../../../../environments/environment';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { isPlatformBrowser } from '@angular/common';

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
  email: string = '';
  token: string = '';
  userType: string= '';
  isBrowser: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private commonService: CommonService, 
    private router: Router, 
    private loadingService: LoadingSpinnerService, 
    private toastService: MessageService, 
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit() {
    this.ciID = this.route.snapshot.queryParams['ciID'];
    this.iid = this.route.snapshot.queryParams['iid'];
    this.cid = this.route.snapshot.queryParams['cid'];
    this.email = this.route.snapshot.queryParams['email'];
    this.token = this.route.snapshot.queryParams['token'];
    this.userType = this.route.snapshot.queryParams['userType'];
    console.log('Route:', this.route);
    console.log(`ciid: ${this.ciID}, iiid: ${this.iid}, cid: ${this.cid}`);
  }

  resend() {
    this.loadingService.showLoading();
    this.commonService.resendverificationemail(this.email, this.token).subscribe({
      next: (response: any) => {
        console.log('Resend verification link:', response);
        if (response?.success) {
          this.loadingService.hideLoading();
          this.router.navigate(['verify-email'], { queryParams: { email: this.email } });
        } else {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Email Verification Resend Failed',
            severity: 'error',
            detail: response.errors[0].message
          });
        }
      }
    })
  }
}
