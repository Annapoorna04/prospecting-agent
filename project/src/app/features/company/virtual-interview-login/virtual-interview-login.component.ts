import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { UserService } from '../../../shared/services/user.service';
import { CommonService } from '../../../shared/services/common.service';
import * as forge from 'node-forge';
import { environment } from '../../../../environments/environment';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { CommonModule } from '@angular/common';
import { co } from '@fullcalendar/core/internal-common';
import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID, Inject } from '@angular/core';
import { SharedModule } from '../../../shared/shared.module';
import { Messaging, getToken } from '@angular/fire/messaging';
import { RegisterValidators } from '../../../shared/validators/register-validators';

@Component({
  selector: 'hb-virtual-interview-login',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, SharedModule],
  templateUrl: './virtual-interview-login.component.html',
  styleUrl: './virtual-interview-login.component.scss'
})
export class VirtualInterviewLoginComponent implements OnInit {
  loginForm: FormGroup;
  hidePassword = true;
  hideConfirmPassword = true;
  publicKey: string = '';
  guid: string = '';
  errorMessage: string = '';
  isLoading = false;
  isButtonLoading = false; // New property for button loading state
  interviewId: string | null = null;
  // New state for email check
  hasPassword: boolean | null = null; // null = not checked, true = has password, false = needs set password
  setPasswordToken: string | null = null;
  notRegistered: boolean = false;
  loginData: any;
  isInitialLoading: boolean = true; // New property for initial loading state
  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private commonService: CommonService,
    private router: Router,
    private route: ActivatedRoute,
    private loadingSpinner: LoadingSpinnerService,
    private toastService: MessageService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private msg: Messaging
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
  }

ngOnInit() {
  this.route.paramMap.subscribe(params => {
    this.interviewId = params.get('interviewId');
    this.loginData = JSON.parse(localStorage.getItem('loginData') || '{}');
    
    if (this.loginData?.email && this.interviewId && this.loginData?.token) {
      // User is already logged in, fetch interview token
      this.fetchInterviewToken(this.loginData.email, this.interviewId);
    } else {
      // User needs to login, show login form after initial loading
      this.isInitialLoading = false;
    }
  });
  this.fetchPublicKey();
}


  // Called when email field loses focus
  onEmailBlur() {
    const email = this.loginForm.get('email')?.value;
    // Clear previous state
    this.notRegistered = false;
    
    if (!email || !this.loginForm.get('email')?.valid) {
      this.hasPassword = null;
      this.notRegistered = false;
      if (email && !this.loginForm.get('email')?.valid) {
        this.toastService.add({
          severity: 'error',
          summary: 'Invalid Email',
          detail: 'Not a valid email.',
          life: 3000
        });
      }
      return;
    }
    this.userService.userHasPassword(email).subscribe({
      next: (res) => {
        if (res.success && res.statusCode === 200 && res.data && res.data.token) {
          // User does not have a password, needs to set
          this.hasPassword = false;
          this.setPasswordToken = res.data.token;
          this.notRegistered = false;
          this.setSetPasswordForm();
        } else if (res.success && res.statusCode === 200 && res.message === 'User already has a password.') {
          this.hasPassword = true;
          this.setPasswordToken = null;
          this.notRegistered = false;
          this.setLoginPasswordForm();
        } else if (!res.success && res.statusCode === 400 && res.message && 
                   (res.message.includes('not registered') || res.message.includes('not registered in Hiperbrains'))) {
          this.hasPassword = null;
          this.setPasswordToken = null;
          this.notRegistered = true;
          this.setLoginPasswordForm();
          this.toastService.add({
            severity: 'error',
            summary: 'Account Not Found',
            detail: res.message || 'Your account is not registered.',
            life: 3000
          });
        } else if (!res.success && res.statusCode === 400) {
          // Handle any other 400 errors
          this.hasPassword = null;
          this.setPasswordToken = null;
          this.notRegistered = false;
          this.setLoginPasswordForm();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: res.message || 'Invalid request.',
            life: 3000
          });
        } else {
          this.hasPassword = null;
          this.setPasswordToken = null;
          this.notRegistered = false;
          this.setLoginPasswordForm();
        }
      },
      error: (err) => {
        this.hasPassword = null;
        this.setPasswordToken = null;
        this.notRegistered = false;
        this.setLoginPasswordForm();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message || 'Bad request.',
          life: 3000
        });
      }
    });
  }

  setSetPasswordForm() {
    this.loginForm = this.fb.group({
      email: [this.loginForm.get('email')?.value, [Validators.required, Validators.email]],
      newPassword: ['', [Validators.required, Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[#@_$!^%*?&-])[A-Za-z\\d#@_$!^%*?&-]{8,}$')]],
      confirmPassword: ['', [Validators.required, Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[#@_$!^%*?&-])[A-Za-z\\d#@_$!^%*?&-]{8,}$')]],
    }, { validators: RegisterValidators.match('newPassword', 'confirmPassword') });
    
    // Initially disable confirm password field
    this.loginForm.get('confirmPassword')?.disable();
  }

  setLoginPasswordForm() {
    this.loginForm = this.fb.group({
      email: [this.loginForm.get('email')?.value, [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
  }


  fetchPublicKey() {
    this.userService.getPublicKey().subscribe({
      next: (response) => {
        this.publicKey = response.data.publicKey;
        this.guid = response.data.keyGuid;
      },
      error: () => {
        this.errorMessage = 'Failed to fetch encryption key.';
      }
    });
  }

  encryptPassword(password: string): string {
    if (!this.publicKey) {
      return password;
    }
    try {
      let encryptedData = '';
      const cleanedPublicKey = this.publicKey
        ?.replace('-----BEGIN PUBLIC KEY-----', '')
        ?.replace('-----END PUBLIC KEY-----', '')
        ?.replace(/\n/g, '')
        ?.replace(/\r/g, '');
      const publicKeyAsn1 = forge.util.decode64(cleanedPublicKey);
      const publicKeyForge = forge.pki.publicKeyFromAsn1(forge.asn1.fromDer(publicKeyAsn1));
      const encryptedBytes = publicKeyForge.encrypt(password, 'RSA-OAEP', {
        md: forge.md.sha256.create(),
      });
      encryptedData = forge.util.encode64(encryptedBytes);
      return encryptedData;
    } catch (error) {
      return password;
    }
  }

  togglePasswordVisibility() {
    this.hidePassword = !this.hidePassword;
  }

  toggleConfirmPasswordVisibility() {
    this.hideConfirmPassword = !this.hideConfirmPassword;
  }

  isConfirmPasswordDisabled(): boolean {
    const newPasswordControl = this.loginForm.get('newPassword');
    const confirmPasswordControl = this.loginForm.get('confirmPassword');
    
    // If new password is invalid, disable confirm password control
    if (newPasswordControl && !newPasswordControl.valid) {
      confirmPasswordControl?.disable();
      return true;
    } else {
      confirmPasswordControl?.enable();
      return false;
    }
  }

  onNewPasswordChange() {
    this.isConfirmPasswordDisabled();
  }

  onNextClicked() {
    this.onEmailBlur();
  }

 async onSubmit() {
    if (this.loginForm.valid) {
      // Set button loading state immediately
      this.isButtonLoading = true;
      
      if (this.hasPassword === false && this.setPasswordToken) {
        // User needs to set password, call reset password endpoint
        const email = this.loginForm.get('email')?.value;
        const newPassword = this.loginForm.get('newPassword')?.value;
        const confirmPassword = this.loginForm.get('confirmPassword')?.value;
        // Call reset password API (implement this in UserService if not present)
        this.isLoading = true;
        this.loadingSpinner.showLoading();
        this.userService.resetPasswordWithToken({
          email,
          token: this.setPasswordToken,
          newPassword,
          confirmPassword
        }).subscribe({
          next: (res) => {
            this.isLoading = false;
            this.isButtonLoading = false;
            this.loadingSpinner.hideLoading();
            if (res.success && res.statusCode === 200) {
              this.toastService.add({
                severity: 'success',
                summary: 'Password Set',
                detail: 'Your password has been set. Please log in.',
                life: 3000
              });
              this.hasPassword = true;
              this.setLoginPasswordForm();
            } else {
              this.toastService.add({
                severity: 'error',
                summary: 'Password Set Failed',
                detail: res.message || 'Failed to set password.',
                life: 3000
              });
            }
          },
          error: () => {
            this.isLoading = false;
            this.isButtonLoading = false;
            this.loadingSpinner.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Password Set Failed',
              detail: 'Failed to set password.',
              life: 3000
            });
          }
        });
        return;
      }
      this.isLoading = true;
      this.loadingSpinner.showLoading();

      // Wait for public key to be available if not already fetched
      if (!this.publicKey || !this.guid) {
        try {
          await this.fetchPublicKeyWithPromise();
        } catch (error) {
          return;
        }
      }
      const email: string = this.loginForm.get('email')?.value ?? '';
      const password = this.loginForm.get('password')?.value ?? '';
      const encryptedPassword = this.encryptPassword(password);
      
      // Check if FCM token exists, if not generate it
      let fCMToken = sessionStorage.getItem('FCM_TOKEN');
      if (!fCMToken) {
        try {
          fCMToken = await this.generateFCMToken();
        } catch (error) {
          fCMToken = '';
        }
      }
      
      const loginPayload = { email, password: encryptedPassword, userType: 'COMPANY_ADMIN', fCMToken: fCMToken || '', keyGuid: this.guid ,interviewId: this.interviewId};
      this.userService.login(loginPayload, 'virtualInterview').subscribe({
        next: (response) => {
          this.isLoading = false;
          this.isButtonLoading = false;
          this.loadingSpinner.hideLoading();
          console.log('response', response.message);
          if (response?.success && response.statusCode === 200) {
            if (this.interviewId) {
              // window.open(`${environment.videocallingBaseUrl}/?token=${response.data}`, '_blank');
              window.location.href = `${environment.videocallingBaseUrl}/?token=${response.data}`;
              this.router.navigate(['/home']);
            }
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Login Failed',
              detail: response.message || 'Login failed. Please check your credentials.',
              life: 3000
            });
          }
        },
        error: (err) => {
          this.isLoading = false;
          this.isButtonLoading = false;
          this.loadingSpinner.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Login Failed',
            detail: this.userService.getErrorMassage() || 'Login failed. Please check your credentials.',
            life: 3000
          });
        }
      });
      
    } else {
      this.isButtonLoading = false;
      this.loginForm.markAllAsTouched();
    }
  }
  private fetchPublicKeyWithPromise(): Promise<void> {
  return new Promise((resolve, reject) => {
    this.userService.getPublicKey().subscribe({
      next: (response) => {
        this.publicKey = response.data.publicKey;
        this.guid = response.data.keyGuid;
        resolve();
      },
      error: (err) => {
        reject(err);
      }
    });
  });
}

private async generateFCMToken(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!isPlatformBrowser(this.platformId)) {
      resolve('');
      return;
    }

    navigator.serviceWorker
      .register('/firebase-messaging-sw.js', {
        type: 'module',
      })
      .then((serviceWorkerRegistration) => {
        getToken(this.msg, {
          vapidKey: `BEYW7E1o2n280iNK_gmrPjasT9bSKYE-ucDRtMrP167UvBgyz7m-gcCDyYHAyKPAu_q_G0ZFPKC2O1uFuiXF6h0`,
          serviceWorkerRegistration: serviceWorkerRegistration,
        }).then((token: any) => {
          sessionStorage.setItem('FCM_TOKEN', token);
          resolve(token);
        }).catch((error) => {
          reject(error);
        });
      })
      .catch((error) => {
        reject(error);
      });
  });
}
fetchInterviewToken(email: string, interviewId: string, retryCount: number = 3) {
  this.commonService.getInterviewLinkToken(email, interviewId).subscribe({
    next: (response) => {
      this.isInitialLoading = false; // Hide loading state
      if (response && response.statusCode === 200 && response.data) {
        // window.open(
        //   `${environment.videocallingBaseUrl}/?token=${response.data}`,
        //   '_blank'
        // );
        window.location.href = `${environment.videocallingBaseUrl}/?token=${response.data}`;
      } else if (retryCount > 0) {
        this.fetchInterviewToken(email, interviewId, retryCount - 1);
      } else {
        // If all retries failed, show login form
        this.isInitialLoading = false;
      }
    },
    error: () => {
      this.isInitialLoading = false; // Hide loading state
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'You Are Not Invited to Interview.',
        life: 3000
      });
    }
  });
}
}

