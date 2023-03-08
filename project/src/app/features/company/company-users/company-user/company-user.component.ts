import { Component, OnInit } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { take } from 'rxjs';
import { IAppState } from 'src/app/core/store/core.state';
import { selectCountries } from 'src/app/core/store/master-data/master-data.selectors';
import { MessageConstants, userRoleConstants } from 'src/app/shared/constants/shared.constants';
import { ICountry } from 'src/app/shared/models/master-data.model';
import { ISignUpFormGroup } from 'src/app/shared/models/signup-model';
import { CommonService } from 'src/app/shared/services/common.service';
import { UserService } from 'src/app/shared/services/user.service';

@Component({
  selector: 'hb-company-user',
  templateUrl: './company-user.component.html',
  styleUrls: ['./company-user.component.scss']
})
export class CompanyUserComponent implements OnInit {
  value1?: string;
  addUserFormGroup!: FormGroup<ISignUpFormGroup>;
  countries: ICountry[] = [];
  accessRoles = [
    { userType: userRoleConstants.companyAdmin, role: 'Admin' },
    { userType: userRoleConstants.companyUser, role: 'User' }
  ];

  constructor(private userService: UserService,
    private commonService: CommonService,
    private toastService: MessageService,
    private store: Store<IAppState>) {

  }

  ngOnInit() {
    this.addUserFormGroup = this.commonService.createSignUpForm();

    this.store.pipe(select(selectCountries), take(1)).subscribe(countries => this.countries = countries ?? []);
  }

  addUser(): void {
    this.addUserFormGroup.controls.password.setValue(this.userService.encrypt('Password-123'));
    this.userService.signUp(this.addUserFormGroup).subscribe({
      next: (response) => {
        if (response?.status === MessageConstants.success) {
          this.toastService.add({
            severity: response.status,
            summary: 'User Registration',
            detail: response?.message,
            life: 3000
          });
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'User Registration Error',
            detail: 'User Registration failed.'
          });
        }
      },
      error: (error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'User Registration Error',
          detail: 'User Registration failed.'
        });
      }
    });
  }



}
