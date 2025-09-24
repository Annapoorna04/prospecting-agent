import { Component } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { FormControl, Validators, FormGroup } from '@angular/forms';
import { validateEmailWithTwoDotsMax } from '../../../shared/validators/email-validators';

@Component({
  selector: 'hb-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss'],
})
export class ForgotPasswordComponent {
  showPassword: boolean = true;
  showConfirmPassword: boolean = true;
  interviewId: string | null = null;
  
  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private commonService: CommonService,
    private loadingService: LoadingSpinnerService,
    private toastService: MessageService
  ) {
    // Capture interview ID from query parameters and store it
    this.route.queryParams.subscribe(params => {
      this.interviewId = params['interviewId'] || null;
      if (this.interviewId) {
        // Use localStorage for persistence across browser sessions
        localStorage.setItem('virtualInterviewId', this.interviewId);
      }
    });
  }

  images = {
    fp: `/assets/app-images}/forgot-password.png`,
  };
  forgotimg = {
    sucess: `/assets/app-images}/sucess-icon.png`,
  };

  userEmailFormGroup = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.pattern('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'), validateEmailWithTwoDotsMax]
    })
  });

  onSubmit(): void {
    if (this.userEmailFormGroup.valid) {
      this.loadingService.showLoading();
      const payload = this.userEmailFormGroup.get('email')!.value;
      this.commonService.forgotPassword(payload).subscribe({
        next: (response) => {
          if (response.success) {
            setTimeout(() => {
              this.loadingService.hideLoading();
              this.visible = true;
            }, 1000);
            this.toastService.add({
              severity: 'success',
              summary: 'Forgot Password',
              detail: response?.message,
              life: 3000,
            });
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Forgot Password',
              detail: response?.message,
              life: 3000,
            });
            this.loadingService.hideLoading();
          }
        },
        error: (error) => {
          let err:any = sessionStorage.getItem('errorMassage') ? sessionStorage.getItem('errorMassage') : '';
          this.toastService.add({
            severity: 'error',
            summary: 'Reset Password',
            detail:err ,
            life: 3000,
          });
          this.loadingService.hideLoading();
        },
      });
    }
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  visible: boolean = false;
  showDialog() {
    this.visible = false;
    // this.router.navigateByUrl(`/home`);
    const storedData = JSON.parse(localStorage.getItem('loginData') || '{}'); // Replace 'userData' with the actual key
    const userType = storedData.userType || [];
  
    if (userType.includes('SUPER_ADMIN')) {
      this.router.navigate(['/login/superAdmin']);
    } else {
      this.router.navigate(['/home']);
    }
  }
}
