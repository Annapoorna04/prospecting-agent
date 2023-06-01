import { Component } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { Store, select } from '@ngrx/store';
import { Observable } from 'rxjs';
import { IChangePasswordFormGroup } from 'src/app/shared/models/shared.models';
import { CommonService } from 'src/app/shared/services/common.service';
import { selectShowCurrentSession } from '../../store/core.selectors';
import { MessageService } from 'primeng/api';
import { Router } from '@angular/router';
import { environment } from 'src/environments/environment';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { IAppState } from 'src/app/core/store/core.state';
import { LoadingSpinnerService } from 'src/app/shared/services/loading-spinner.service';

@Component({
  selector: 'hb-change-password',
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.scss']
})
export class ChangePasswordComponent {
  changePasswordForm!: FormGroup<IChangePasswordFormGroup>;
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
     private loadingService: LoadingSpinnerService) {
      this.currentUser$ = this._store.pipe(select(selectLoggedInUser));
      this.store.select(selectLoggedInUser).subscribe(user => this.loggedInUser = user);
     }

  ngOnInit() {
    this.temporaryPass = localStorage.getItem("TempPassword");
    this.store.pipe(select(selectShowCurrentSession)).subscribe(session => {
      this.currentSession = session;
    })
    this.commonService.createChangePasswordForm().subscribe(response => {
      console.log('R', response);
      this.changePasswordForm = response.changePasswordForm;
    });
  }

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
    console.log('Change Password Submit:', this.changePasswordForm.value);
    // if ( this.changePasswordForm.valid ) {
      this.loadingService.showLoading();
      this.commonService.changePassword(this.changePasswordForm).subscribe({
        next: response => {
          console.log('Change password response:', response);
          if ( response.success ) {
            setTimeout(() => {
              this.loadingService.hideLoading();
              this.visible = true;
            }, 1000);
           
            localStorage.setItem("TempPassword",JSON.stringify(false));
            this.toastService.add({
              severity: 'success',
              summary: 'Change Password',
              detail: response?.message,
              life: 3000
            });
            localStorage.setItem("TempPassword",JSON.stringify(false));
            // this.rotuer.navigateByUrl(`/${this.currentSession}/dashboard`);
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Change Password',
              detail: response?.message,
              life: 3000
            });
          }
        },
        error: error => {
          this.toastService.add({
            severity: 'error',
            summary: 'Change Password',
            detail: error?.message,
            life: 3000
          });
        }
      });
    // }
  }

  visible: boolean = false;
  showDialog() {
      this.visible = false;
      this.rotuer.navigateByUrl(`/${this.currentSession}/dashboard`);
  }



}
