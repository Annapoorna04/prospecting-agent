import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { UserService } from '../../../shared/services/user.service';
import { MessageService } from 'primeng/api';
import { isPlatformBrowser } from '@angular/common';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { Router } from '@angular/router';
@Component({
  selector: 'hb-multi-factor-authentication',
  templateUrl: './multi-factor-authentication.component.html',
  styleUrl: './multi-factor-authentication.component.scss'
})
export class MultiFactorAuthenticationComponent implements OnInit{
  keyForMfa: string = 'nwza a5pj cscc6 i7ej hqzp hhrl 4gk7 n4ov';
  QRkeyForMfa: string = '';
  mfaForm = new FormGroup({
    code: new FormControl('', [Validators.required])
  });
  verifyError: string = '';
  successPopup: boolean = false;
  isMfaActivated: boolean = false;
  isBrowser: boolean = false;
  userEmail: string = '';
  constructor(private userService: UserService,  @Inject(PLATFORM_ID) public platformId: Object,
  private loadingService: LoadingSpinnerService, private toastService: MessageService, private router: Router) {
    this.isBrowser = isPlatformBrowser(this.platformId)
  }
  ngOnInit(): void {
    this.userEmail = this.userService.getLoginUser();
    // if(this.isBrowser)
    // {
    //   const isMfaActivated = localStorage.getItem('mfaActivated');
    //   if(isMfaActivated) {
    //     this.isMfaActivated = isMfaActivated === 'true'
    //     if(!this.isMfaActivated)
    //       {
    //         this.verifyMfa();
    //       }
    //   }
    //   else {
    //     this.verifyMfa();
    //   }
    // }
    // this.checkMFA();
    this.verifyMfa();
  }

  // checkMFA() {
  //   this.userService.checkMFA(this.userEmail).subscribe((res:any)=>{
  //     this.isMfaActivated  = res.data;
  //     if(!this.isMfaActivated)
  //     {
        
  //     }
  //   },(err:any)=> {
  //     this.toastService.add({
  //       severity: 'error',
  //       summary: 'Check MFA',
  //       detail: this.userService.getErrorMassage()
  //     })
  //     this.userService.navigateToDashboard();
  //   })
  // }

  verifyMfa() {
    this.loadingService.showLoading();
    this.userService.MFASetup(this.userEmail || '').subscribe({
      next: (res: any) => {
        // console.log({res});
      const issuer = 'HiperBrain';
      this.keyForMfa = res.data.authenticatorKey;
      this.QRkeyForMfa = `otpauth://totp/${issuer}:${this.userEmail}?secret=${res.data.authenticatorKey}&issuer=${issuer}`;
      this.loadingService.hideLoading();
      }, error: (err: any) => {
        this.loadingService.hideLoading();
      this.isMfaActivated = false;
      const errormsg = this.userService.getErrorMassage()
      this.isMfaActivated = !!(errormsg && errormsg === '2FA already enabled');
      if(!this.isMfaActivated)
      {
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Check MFA',
          detail: 'Error occurred while checking MFA.'
        });

        this.userService.navigateToDashboard();
        this.keyForMfa = '';
      }
      }
    })
  }

  registerGetMFAClient()  {
    this.loadingService.showLoading();
    const payload = {
      code: this.mfaForm.get('code')?.value || "",
      email: this.userEmail
    }
    this.userService.postMFAClient(payload).subscribe((res)=>{
      // console.log({res});
      this.successPopup = true;
      this.mfaForm.reset();
      // this.verifyError = '';
      this.loadingService.hideLoading();
      // this.toastService.add({
      //   severity:'success',
      //   summary: 'Success - Verify MFA',
      //   detail: 'MFA verification successful.'
      // });
      this.loadingService.hideLoading();
    }, (err)=>{
      this.loadingService.hideLoading();
      const errorMsg = this.userService.getErrorMassage();
      if(errorMsg === 'Invalid code')
        {
          this.mfaForm.get('code')?.reset();
        }
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Register MFA Client',
        detail: this.userService.getErrorMassage()
      });
    })
  }
  cancel()
  {
    this.successPopup = false;
    localStorage.setItem('mfaActivated','true');
    this.userService.navigateToDashboard();
  }

  deactivateMfa() {
    this.loadingService.showLoading();
    this.userService.disableMfa(this.userEmail || '').subscribe((res)=> {
      // console.log({res});
      this.isMfaActivated = false;
      this.successPopup = false;
      localStorage.setItem('mfaActivated','false');
      this.loadingService.hideLoading();
      this.toastService.add({
        severity:'success',
        summary: 'Success - Deactivate MFA',
        detail: 'MFA has been deactivated successfully.'
      });
      this.verifyMfa();
    },(err)=> {
      this.loadingService.hideLoading();
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Deactivate MFA Client',
        detail: this.userService.getErrorMassage()
      });
    })
    
  }
}
