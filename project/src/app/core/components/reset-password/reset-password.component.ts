import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { MessageService } from 'primeng/api';
import { RegisterValidators } from '../../../shared/validators/register-validators';

@Component({
  selector: 'hb-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss',
})
export class ResetPasswordComponent {
  showPassword: boolean = true;
  showConfirmPassword: boolean = true;
  token: string = '';
  email: string = '';
  images = {
    banner2: `${environment.imageSrc}/logo.png`,
    companyDown: `${environment.imageSrc}/dwn-comp-icon.png`,
    jobDown: `${environment.imageSrc}/dwn-job-icon.png`,
    interviewerDown: `${environment.imageSrc}/dwn-inter-icon.png`,
    sucess: `${environment.imageSrc}/sucess-icon.png`,
    fp: `${environment.imageSrc}/forgot-password.png`,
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
    if(this.userType == 'CANDIDATE'){
      this.rotuer.navigateByUrl(`/login/candidate`);
    } else if(this.userType == 'EXTERNAL_INTERVIEWER'){
      this.rotuer.navigateByUrl(`/login/interviewer`);
    } else  if(this.userType == 'SUPER_ADMIN'){
      this.rotuer.navigateByUrl(`/login/superAdmin`);
    }
  }
}
