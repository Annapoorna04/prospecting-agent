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

  constructor(private commonService: CommonService, private store: Store, private toastService: MessageService, private rotuer: Router) {}

  ngOnInit() {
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
    if ( this.changePasswordForm.valid ) {
      this.commonService.changePassword(this.changePasswordForm).subscribe({
        next: response => {
          console.log('Change password response:', response);
          if ( response.success ) {
            this.toastService.add({
              severity: 'success',
              summary: 'Change Password',
              detail: response?.message,
              life: 3000
            });
            this.rotuer.navigateByUrl(`/${this.currentSession}/dashboard`);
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
    }
  }

  visible!: boolean;
  showDialog() {
      this.visible = true;
  }
  images = {
    sucess: `${environment.imageSrc}/sucess-icon.png`,
  }


}
