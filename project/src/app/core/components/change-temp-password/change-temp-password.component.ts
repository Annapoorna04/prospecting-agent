import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Store, select } from '@ngrx/store';
import { Observable } from 'rxjs';
import { selectLoggedInUser, selectShowCurrentSession } from '../../store/core.selectors';
import { MessageService } from 'primeng/api';
import { Router } from '@angular/router';
import { IChangePasswordFormGroup } from '../../../shared/models/shared.models';
import { environment } from '../../../../environments/environment';
import { ICurrentUser } from '../../interfaces/current-user';
import { CommonService } from '../../../shared/services/common.service';
import { IAppState } from '../../store/core.state';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { isPlatformBrowser } from '@angular/common';
import { an } from '@fullcalendar/core/internal-common';
import { UserService } from '../../../shared/services/user.service';
import { RegisterValidators } from '../../../shared/validators/register-validators';

@Component({
  selector: 'hb-change-password',
  templateUrl: './change-temp-password.component.html',
  styleUrls: ['./change-temp-password.component.scss']
})
export class ChangeTempPasswordComponent {
  showOldPassword: boolean = true;
  showPassword: boolean = true;
  showConfirmPassword: boolean = true;
  currentSession: string | null = null;
  temporaryPass: string | null = null;
  images = {
    banner2: `${environment.imageSrc}/logo.png`,
    companyDown: `${environment.imageSrc}/dwn-comp-icon.png`,   
    jobDown: `${environment.imageSrc}/dwn-job-icon.png`, 
    interviewerDown: `${environment.imageSrc}/dwn-inter-icon.png`, 
    sucess: `${environment.imageSrc}/sucess-icon.png`,
  }
  currentUser$: Observable<ICurrentUser | null>;
  loggedInUser: ICurrentUser | null =null;
  constructor(private commonService: CommonService,
     private store: Store,
     private _store: Store<IAppState>, 
     private toastService: MessageService, 
     private rotuer: Router,
     private loadingService: LoadingSpinnerService,
     private userService: UserService,
     @Inject(PLATFORM_ID) private platformId: Object) {
      this.currentUser$ = this._store.pipe(select(selectLoggedInUser));
      this.store.select(selectLoggedInUser).subscribe(user => this.loggedInUser = user);
     }

  ngOnInit() {
    if(isPlatformBrowser(this.platformId)){
      this.temporaryPass = localStorage.getItem("TempPassword");
      let userEmail = sessionStorage.getItem('userEmail') as string;
      this.changePasswordForm.get('email')?.setValue(userEmail);
    }
    this.store.pipe(select(selectShowCurrentSession)).subscribe(session => {
      this.currentSession = session;
    })
    const loggedEmail = this.userService.getLoginUser();
    
  }

  changePasswordForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email]
    }),
    oldPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[#@_$!^%*?&-])[A-Za-z\\d#@_$!^%*?&-]{8,}$')]
    }),
    newPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[#@_$!^%*?&-])[A-Za-z\\d#@_$!^%*?&-]{8,}$')]
    }),
    confirmNewPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[#@_$!^%*?&-])[A-Za-z\\d#@_$!^%*?&-]{8,}$')]
    })
  }, [RegisterValidators.match('newPassword', 'confirmNewPassword')]);

  toggleOldPassword() {
    this.showOldPassword = !this.showOldPassword;
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  updatePassword() {
    //console.log('Change Password Submit:', this.changePasswordForm.value);
    if ( this.changePasswordForm.valid ) {
      this.loadingService.showLoading();
      const payload = this.changePasswordForm.getRawValue();
      this.commonService.changePassword(payload).subscribe({
        next: response => {
          //console.log('Change password response:', response);
          if ( response.success ) {
            setTimeout(() => {
              this.loadingService.hideLoading();
              this.visible = true;
            }, 1000);
            if(isPlatformBrowser(this.platformId)){
              localStorage.setItem("TempPassword",JSON.stringify(false));
            }
            this.toastService.add({
              severity: 'success',
              summary: 'Change Password',
              detail: response?.message,
            });
            this.userService.clearLoginUser('noroute');
            this.rotuer.navigateByUrl(`/login/${this.currentSession}`);
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Change Password',
              detail: response?.message,
            });
          this.loadingService.hideLoading();
          }
        },
        error: error => {
          this.toastService.add({
            severity: 'error',
            summary: 'Change Password',
            detail: error?.message,
          });
          this.loadingService.hideLoading();
        }
      });
    }
  }

  visible: boolean = false;
  showDialog() {
      this.visible = false;
      this.rotuer.navigateByUrl(`/home`);
  }
}
