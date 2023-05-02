import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { CommonService } from 'src/app/shared/services/common.service';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-confirm-email',
  templateUrl: './confirm-email.component.html',
  styleUrls: ['./confirm-email.component.scss']
})
export class ConfirmEmailComponent {
  token: string = '';
  email: string = '';

  error: boolean = false;

  images = {
    verify: `${environment.imageSrc}/verify-mail.png`,
  }

  constructor(private route: ActivatedRoute, private router: Router, private commonService: CommonService, private toastService: MessageService) {}

  ngOnInit() {
    this.token = this.route.snapshot.queryParams['token'];
    this.email = this.route.snapshot.queryParams['email'];
    console.log('Email token:', decodeURI(this.token));
    console.log('Email:', this.email);

    this.commonService.verifyEmail(this.email, this.token).subscribe({
      next: response => {
        console.log('VerifyEmail response:', response);
        if ( response.statusCode === 200 ) {
          this.toastService.add({
            severity: 'success',
            summary: 'Email Verification',
            detail: `Email has been verified successfully.`
          });
          this.router.navigateByUrl('/');
        } else {
          this.toastService.add({
            severity: 'failed',
            summary: 'Failed Email Verification',
            detail: `Email verification failed. Please try again.`
          });
          this.error = true;
        }
      },
      error: error => {
        this.toastService.add({
          severity: 'failed',
          summary: 'Failed Email Verification',
          detail: `Email verification failed. Please try again.`
        });
        this.error = true;
      }
    });
  }

  onResend() {
    this.toastService.add({
      severity: 'success',
      summary: 'Resend Email',
      detail: `Email has been resent successfully.`
    });
  }
}
