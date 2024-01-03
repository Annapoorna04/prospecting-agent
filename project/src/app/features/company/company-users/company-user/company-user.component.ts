import { Component, OnInit } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { combineLatest, map, take } from 'rxjs';
import { ICompany } from '../../../../core/interfaces/company';
import { ICurrentUser } from '../../../../core/interfaces/current-user';
import { selectCurrentCompany } from '../../../../core/store/company/company.selectors';
import { selectLoggedInUser } from '../../../../core/store/core.selectors';
import { IAppState } from '../../../../core/store/core.state';
import { userRoleConstants } from '../../../../shared/constants/shared.constants';
import { ISignUpFormGroup } from '../../../../shared/models/signup-model';
import { CommonService } from '../../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { UserService } from '../../../../shared/services/user.service';

@Component({
  selector: 'hb-company-user',
  templateUrl: './company-user.component.html',
  styleUrls: ['./company-user.component.scss']
})
export class CompanyUserComponent implements OnInit {
  addUserFormGroup!: FormGroup<ISignUpFormGroup>;
  userTypes = [
    { userType: userRoleConstants.companyAdmin, role: 'Admin' },
    { userType: userRoleConstants.companyUser, role: 'User' }
  ];
  currentCompany!: ICompany | null;
  currentUser!: ICurrentUser | null;

  constructor(private userService: UserService,
    private commonService: CommonService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private store: Store<IAppState>) {  }

  ngOnInit() {
    combineLatest([
      this.store.pipe(select(selectCurrentCompany),take(1)),
      this.store.pipe(select(selectLoggedInUser),take(1))
    ]).subscribe(data => {
      this.currentCompany = data[0];
      this.currentUser = data[1];
    });

    this.addUserFormGroup = this.commonService.createSignUpForm();
  }

  addUser(): void {
    // this.addUserFormGroup.controls.password.setValue(this.userService.encrypt('Password-123'));
    this.addUserFormGroup.controls.companyName.setValue(this.currentCompany?.companyName ?? '');
    this.addUserFormGroup.controls.countryID.setValue(this.currentCompany?.countryID ?? 0);

    console.log('Add User Form check:', this.addUserFormGroup.value);
    this.loadingService.showLoading();
    this.userService.signUp(this.addUserFormGroup).subscribe({
      next: (response) => {
        if (response?.statusCode === 200) {
          this.toastService.add({
            severity: 'success',
            summary: 'User Registration',
            detail: response?.message,
            life: 3000
          });
          this.loadingService.hideLoading();
          this.addUserFormGroup.reset();
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'User Registration Error',
            detail: 'User Registration failed.'
          });
          this.loadingService.hideLoading();
        }     
      },
      error: (error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'User Registration Error',
          detail: 'User Registration failed.'
        });
        this.loadingService.hideLoading();
      }
    });
  }
}
