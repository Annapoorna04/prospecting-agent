import { Component, OnInit, Input, Output, EventEmitter, Inject, PLATFORM_ID } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Store, select } from '@ngrx/store';
import { Observable } from 'rxjs';
import { selectLoggedInUser, selectShowCurrentSession } from '../../store/core.selectors';
import { MessageService } from 'primeng/api';
import { Router } from '@angular/router';
import { ICurrentUser } from '../../interfaces/current-user';
import { CommonService } from '../../../shared/services/common.service';
import { IAppState } from '../../store/core.state';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { isPlatformBrowser } from '@angular/common';
import { UserService } from '../../../shared/services/user.service';
import { RegisterValidators } from '../../../shared/validators/register-validators';

@Component({
  selector: 'hb-change-password',
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.scss']
})
export class ChangePasswordComponent implements OnInit {
  @Input() isVisible = false;
  @Output() modalClosed = new EventEmitter<void>();
  
  showOldPassword: boolean = true;
  showPassword: boolean = true;
  showConfirmPassword: boolean = true;
  currentSession: string | null = null;
  temporaryPass: string | null = null;
  visible: boolean = false;
  
  images = {
    banner2: `/assets/app-images/logo.png`,
    companyDown: `/assets/app-images/dwn-comp-icon.png`,   
    jobDown: `/assets/app-images/dwn-job-icon.png`, 
    interviewerDown: `/assets/app-images/dwn-inter-icon.png`, 
    sucess: `/assets/app-images/sucess-icon.png`,
  }
  currentUser$: Observable<ICurrentUser | null>;
  loggedInUser: ICurrentUser | null = null;
  
  constructor(private commonService: CommonService,
     private store: Store,
     private _store: Store<IAppState>, 
     private toastService: MessageService, 
     private router: Router,
     private loadingService: LoadingSpinnerService,
     private userService: UserService,
     @Inject(PLATFORM_ID) private platformId: Object) {
      this.currentUser$ = this._store.pipe(select(selectLoggedInUser));
      this.store.select(selectLoggedInUser).subscribe(user => this.loggedInUser = user);
     }

  ngOnInit() {
    if(isPlatformBrowser(this.platformId)){
      this.temporaryPass = localStorage.getItem("TempPassword");
    }
    this.store.pipe(select(selectShowCurrentSession)).subscribe(session => {
      this.currentSession = session;
    })
    const loggedEmail = this.userService.getLoginUser();
    this.changePasswordForm.get('email')?.setValue(loggedEmail);

    this.changePasswordForm.get('confirmNewPassword')?.valueChanges.subscribe(() => {
      this.checkPasswordMatch();
    });

    this.changePasswordForm.controls['newPassword'].valueChanges.subscribe((x: any) => {
      this.changePasswordForm.get('newPassword')?.markAsTouched();
      this.checkPasswordMatch();
    })

    this.changePasswordForm.controls['confirmNewPassword'].valueChanges.subscribe((x: any) => {
      this.changePasswordForm.get('confirmNewPassword')?.markAsTouched();
    })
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
      validators: [Validators.required]
    })  
  }, 
  [RegisterValidators.match('newPassword', 'confirmNewPassword')]);

  toggleOldPassword() {
    this.showOldPassword = !this.showOldPassword;
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  openModal() {
    this.isVisible = true;
    this.resetForm();
  }

  closeModal() {
    this.isVisible = false;
    this.modalClosed.emit();
    this.resetForm();
  }

  resetForm() {
    this.changePasswordForm.reset();
    this.showOldPassword = true;
    this.showPassword = true;
    this.showConfirmPassword = true;
    const loggedEmail = this.userService.getLoginUser();
    this.changePasswordForm.get('email')?.setValue(loggedEmail);
  }

  updatePassword() {
    if (this.changePasswordForm.valid) {
      this.loadingService.showLoading();
      const payload = this.changePasswordForm.getRawValue();
      this.commonService.changePassword(payload).subscribe({
        next: response => {
          if (response.success) {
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
              life: 3000
            });
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Change Password',
              detail: response?.message,
              life: 3000
            });
            this.loadingService.hideLoading();
          }
        },
        error: error => {
          this.toastService.add({
            severity: 'error',
            summary: 'Change Password',
            detail: error?.message,
            life: 3000
          });
          this.loadingService.hideLoading();
        }
      });
    } else {
      this.validateAllFormFields(this.changePasswordForm);
    }
  }

  validateAllFormFields(changePasswordForm: FormGroup) {
    Object.keys(changePasswordForm.controls).forEach(field => {
      const control = changePasswordForm.get(field);
      if (control instanceof FormControl) {
         control.markAsTouched({ onlySelf: true });
      } else if (control instanceof FormGroup) {
         this.validateAllFormFields(control);
       }
    });
  }

  showDialog() {
      this.visible = false;
      this.closeModal();
      // No routing - just close the modal
  }

  checkPasswordMatch() {
    const oldPassword = this.changePasswordForm.get('oldPassword')?.value;
    const newPassword = this.changePasswordForm.get('newPassword')?.value;
    const confirmPassword = this.changePasswordForm.get('confirmNewPassword')?.value;

    if (newPassword && confirmPassword && newPassword !== confirmPassword) {
      this.changePasswordForm.get('confirmNewPassword')?.setErrors({ noMatch: true });
    } else {
      this.changePasswordForm.get('confirmNewPassword')?.setErrors(null);
    }
    if (oldPassword && newPassword && oldPassword === newPassword) {
      this.changePasswordForm.get('newPassword')?.setErrors({ sameAsOld: true });
    }
  }
}

