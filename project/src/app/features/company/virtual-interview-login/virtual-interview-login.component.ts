import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { UserService } from '../../../shared/services/user.service';
import { CommonService } from '../../../shared/services/common.service';
import * as forge from 'node-forge';
import { environment } from '../../../../environments/environment';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'hb-virtual-interview-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './virtual-interview-login.component.html',
  styleUrl: './virtual-interview-login.component.scss'
})
export class VirtualInterviewLoginComponent implements OnInit {
  loginForm: FormGroup;
  hidePassword = true;
  publicKey: string = '';
  guid: string = '';
  errorMessage: string = '';
  isLoading = false;
  interviewId: string | null = null;

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private commonService: CommonService,
    private router: Router,
    private route: ActivatedRoute,
    private loadingSpinner: LoadingSpinnerService,
    private toastService: MessageService
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
  }

  async ngOnInit() {
    this.fetchPublicKey();
    this.route.paramMap.subscribe(params => {
      this.interviewId = params.get('interviewId');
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

 async onSubmit() {
    if (this.loginForm.valid) {
      this.isLoading = true;
      this.loadingSpinner.showLoading();
      this.errorMessage = '';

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
      const fCMToken = sessionStorage.getItem('FCM_TOKEN')
      console.log(fCMToken);
      const loginPayload = { email, password: encryptedPassword, userType: 'COMPANY_ADMIN', fCMToken:' ', keyGuid: this.guid ,interviewId: this.interviewId};
      this.userService.login(loginPayload, 'virtualInterview').subscribe({
        next: (response) => {
          this.isLoading = false;
          this.loadingSpinner.hideLoading();
          this.errorMessage = response.message;
          console.log('response', response.message);
          if (response?.success && response.statusCode === 200) {
            if (this.interviewId) {
              window.open(`${environment.videocallingBaseUrl}/?token=${response.data}`, '_blank');
              this.router.navigate(['/home']);
            }
          } else {
            this.errorMessage = response.message;
            this.toastService.add({
              severity: 'error',
              summary: 'Login Failed',
              detail: this.errorMessage,
              life: 3000
            });
          }
        },
        error: (err) => {
          this.isLoading = false;
          this.loadingSpinner.hideLoading();
          this.errorMessage = this.userService.getErrorMassage();
          this.toastService.add({
            severity: 'error',
            summary: 'Login Failed',
            detail: this.errorMessage,
            life: 3000
          });
        }
      });
      
    } else {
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
}
