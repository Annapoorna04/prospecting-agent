import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { RegisterValidators } from '../../../shared/validators/register-validators';

@Component({
  selector: 'hb-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss',
})
export class ResetPasswordComponent {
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
  passVerified = false;
  userType: string = '';
  constructor(
    private commonService: CommonService,
    private toastService: MessageService,
    private rotuer: Router,
    private loadingService: LoadingSpinnerService,
    private route: ActivatedRoute
  ) {
    this.route.queryParams.subscribe((params: any) => {
      this.token = params['token'];
      this.email = params['email'];
      this.userType = params['userType']
      
      if (this.token) {
        this.token = this.token.replace(/ /g, '+');

        this.resetPasswordFormGroup.patchValue({
          email: this.email,
          token: this.token,
        });

        let formObject: any = { ...this.resetPasswordFormGroup.value };
        formObject.password = null;
        formObject.confirmPassword = null;

        this.loadingService.showLoading();
        this.commonService.resetPassword(formObject).subscribe({
          next: (data: any) => {
            this.loadingService.hideLoading();
          },
          error: (error: any) => {
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Link expired or already used. Please try again.',
              life: 3000,
            });
            this.rotuer.navigate(['/forgot-password']);
            this.loadingService.hideLoading();
          },
        });
      }
    });
  }

  resetPasswordFormGroup = new FormGroup(
    {
      password: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(
            '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[#@_$!^%*?&-])[A-Za-z\\d#@_$!^%*?&-]{8,}$'
          ),
        ],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(
            '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[#@_$!^%*?&-])[A-Za-z\\d#@_$!^%*?&-]{8,}$'
          ),
        ],
      }),
      email: new FormControl(this.email, {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      token: new FormControl(this.token, {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    [RegisterValidators.match('password', 'confirmPassword')]
  );

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  resetPassword() {
    if (this.resetPasswordFormGroup.valid) {
      this.loadingService.showLoading();
      const payload = this.resetPasswordFormGroup.getRawValue();
      this.commonService.resetPassword(payload).subscribe({
        next: (response: { success: any; message: any }) => {
          if (response.success) {
            setTimeout(() => {
              this.loadingService.hideLoading();
              this.visible = true;
            }, 1000);
            this.toastService.add({
              severity: 'success',
              summary: 'Reset Password',
              detail: response?.message,
              life: 3000,
            });
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Reset Password',
              detail: response?.message,
              life: 3000,
            });
          }
        },
        error: (error: any) => {
          let err: any = sessionStorage.getItem('errorMassage')
            ? sessionStorage.getItem('errorMassage')
            : '';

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
    
    // Check if user came from virtual interview login - this takes priority over userType
    const virtualInterviewId = localStorage.getItem('virtualInterviewId');
    
    if (virtualInterviewId) {
      // Clear the stored interview ID
      localStorage.removeItem('virtualInterviewId');
      // Redirect to virtual interview login with the interview ID
      this.rotuer.navigateByUrl(`/virtual-interview-login/${virtualInterviewId}`);
      return;
    }
    
    // Default behavior for regular login flows (only if not from virtual interview)
    if (this.userType == 'CANDIDATE') {
      this.rotuer.navigateByUrl(`/login/candidate`);
    } else if (this.userType == 'EXTERNAL_INTERVIEWER') {
      this.rotuer.navigateByUrl(`/login/interviewer`);
    } else if (this.userType == 'SUPER_ADMIN') {
      this.rotuer.navigateByUrl(`/login/superAdmin`);
    } else if(this.userType == 'COMPANY_ADMIN') {
      this.rotuer.navigateByUrl(`/login/company`);
    } else {
      this.rotuer.navigateByUrl(`/home`);
    }
  }
}
