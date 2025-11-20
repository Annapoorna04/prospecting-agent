import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { map, delay } from 'rxjs';
import { CommonService } from '../../../shared/services/common.service';
import { isPlatformBrowser } from '@angular/common';
import { UserService } from '../../../shared/services/user.service';

@Component({
  selector: 'hb-confirm-email',
  templateUrl: './confirm-email.component.html',
  styleUrls: ['./confirm-email.component.scss']
})
export class ConfirmEmailComponent {
  token: string = '';
  email: string = '';
  userType: string = '';

  error: boolean = false;
  isBrowser: boolean = false;

  images = {
    verify: `/assets/app-images/verify-mail.png`,
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private commonService: CommonService,
    private toastService: MessageService,
    private userService: UserService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit() {
    this.token = this.route.snapshot.queryParams['token'];
    this.email = this.route.snapshot.queryParams['email'];
    this.userType = this.route.snapshot.queryParams['User_Type'];

    // Prevent API calls during SSR/build
    if (!this.isBrowser) {
      return;
    }

    // Prevent invalid API call (build logs error 400)
    if (!this.email || !this.token) {
      return;
    }

    // Replace spaces with '+'
    if (this.token) {
      this.token = this.token.replace(/ /g, '+');
    }

    // Safe to call API now
    this.commonService.verifyEmail(this.email, this.token).subscribe({
      next: (response) => {
        if (response.statusCode === 200) {
          this.toastService.add({
            severity: 'success',
            summary: 'Email Verification',
            detail: `Email has been verified successfully.`,
          });
          this.router.navigate(['verified'], { queryParams: { userType: this.userType } });
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Failed Email Verification',
            detail: `Email verification failed. Please try again.`,
          });
        }
      },
      error: (error) => {
        if (this.userService.getErrorMassage() === 'Email already verified. !!') {
          this.error = true;
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Failed Email Verification',
            detail: `Email verification failed. Please try again.`,
          });
          this.router.navigate(['/expired'], {
            queryParams: { email: this.email, token: this.token, userType: this.userType },
          });
        }
      },
    });
  }

  redirectToLogin() {
    this.router.navigate([`/login/${this.userType.toLowerCase()}`]);
  }

  onResend(): void {
    this.commonService
      .resendEmailVerification(this.email)
      .pipe(
        map((response) => {
          if (response.statusCode === 200) {
            this.toastService.add({
              severity: 'success',
              summary: 'Resend Email',
              detail: `Email has been resent successfully.`,
            });
          } else {
            this.toastService.add({
              summary: 'Resend Email',
              severity: 'error',
              detail: 'Failed to send email.',
            });
          }
        }),
        delay(3000)
      )
      .subscribe({
        next: () => {
          this.router.navigateByUrl('/');
        },
        error: () => {
          this.toastService.add({
            summary: 'Resend Email',
            severity: 'error',
            detail: 'Failed to send email.',
          });
        },
      });
  }
}
