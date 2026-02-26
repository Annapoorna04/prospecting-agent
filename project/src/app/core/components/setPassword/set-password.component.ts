import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { RegisterValidators } from '../../../shared/validators/register-validators';

@Component({
  selector: 'hb-set-password',
  templateUrl: './set-password.component.html',
  styleUrl: './set-password.component.scss',
})
export class SetPassword {
  showPassword: boolean = false;
  showConfirmPassword: boolean = false;
  token: string = '';
  email: string = '';
  images = {
    banner2: `/assets/app-images/logo.png`,
    companyDown: `/assets/app-images/dwn-comp-icon.png`,
    jobDown: `/assets/app-images/dwn-job-icon.png`,
    interviewerDown: `/assets/app-images/dwn-inter-icon.png`,
    sucess: `/assets/app-images/sucess-icon.png`,
    fp: `/assets/app-images/forgot-password.png`,
  };
  resetPasswordForm: {
    newPassword: string | null;
    confirmNewPassword: string | null;
    email: string | null;
    token: string | null;
  }[] = [];
  passVerified = false
  userType: string = '';

  get pageTypeForLeftSection(): 'company' | 'candidate' | 'interviewer' {
    const normalized = (this.userType || '').toUpperCase();
    if (normalized === 'EXTERNAL_INTERVIEWER') return 'interviewer';
    if (normalized === 'CANDIDATE') return 'candidate';
    return 'company';
  }

  constructor(
    private commonService: CommonService,
    private toastService: MessageService,
    private rotuer: Router,
    private loadingService: LoadingSpinnerService,
    private route: ActivatedRoute,
  ) {

    this.route.queryParams.subscribe((params: any) => {
      this.token = params['token'];
      this.email = params['email'];
      this.userType = params['userType'];
      if (this.token) {
        this.token = this.token.replace(/ /g, '+');

        this.resetPasswordFormGroup.patchValue({
          email: this.email,
          token: this.token,
        });

        let formObject: any = { ...this.resetPasswordFormGroup.value }
        formObject.password = null
        formObject.confirmPassword = null

        this.loadingService.showLoading()
        this.commonService.resetPassword(formObject).subscribe({
          next: (data: any) => {
            this.loadingService.hideLoading()
          },
          error: (error: any) => {
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: "Link expired or already used. Please try again.",
              life: 3000,
            });
            this.rotuer.navigate(['/forgot-password'])
            this.loadingService.hideLoading()
          }
        })
      }
    });
  }

  resetPasswordFormGroup = new FormGroup({
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[#@_$!^%*?&-])[A-Za-z\\d#@_$!^%*?&-]{8,}$')],
    }),
    confirmPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[#@_$!^%*?&-])[A-Za-z\\d#@_$!^%*?&-]{8,}$')],
    }),
    email: new FormControl(this.email, {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    token: new FormControl(this.token, {
      nonNullable: true,
      validators: [Validators.required],
    }),
  }, [RegisterValidators.match('password', 'confirmPassword')]);

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  resetPassword() {
    this.resetPasswordFormGroup.markAllAsTouched()

    if (this.resetPasswordFormGroup.invalid) {
      this.toastService.add({
        severity: 'error',
        summary: 'Set Password',
        detail: 'Invalid details',
        life: 3000,
      });
    }

    if (this.resetPasswordFormGroup.valid) {
      this.loadingService.showLoading();
      const payload = this.resetPasswordFormGroup.getRawValue();
      this.commonService.setPassword(payload).subscribe({
        next: (response: { success: any; message: any }) => {
          this.loadingService.hideLoading();
          const normalizedUserType = (this.userType || '').toUpperCase();
          const targetUrl =
            normalizedUserType === 'EXTERNAL_INTERVIEWER'
              ? '/login/interviewer'
              : normalizedUserType === 'CANDIDATE'
                ? '/login/candidate'
                : '/login/company';
          this.toastService.add({
            severity: 'success',
            summary: 'Set Password',
            detail: response?.message,
          });
          // Clear auth state so login page does not see stale "logged in" user and redirect to 404
          if (typeof window !== 'undefined') {
            sessionStorage.removeItem('auth-token');
            localStorage.removeItem('loginData');
            localStorage.removeItem('hiperbrains-state');
          }
          // Use full page navigation to avoid Angular router 404 when navigating to login
          const fullUrl = typeof window !== 'undefined' ? window.location.origin + targetUrl : targetUrl;
          if (typeof window !== 'undefined') {
            window.location.href = fullUrl;
          } else {
            this.rotuer.navigateByUrl(targetUrl);
          }
        },
        error: (error: any) => {
          this.loadingService.hideLoading();
          let err: any = sessionStorage.getItem('errorMassage') ? sessionStorage.getItem('errorMassage') : ''
          this.toastService.add({
            severity: 'error',
            summary: 'Reset Password',
            detail: err,
            life: 3000,
          });
        },
      });
    }
  }

  visible: boolean = false;
  showDialog() {
    this.visible = false;
    this.rotuer.navigate(['/login/company']);
  }
}
