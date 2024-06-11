import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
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
import { isPlatformBrowser } from '@angular/common';
import { CandidateSharedService } from '../../../../shared/services/candidate.service';
import { CompanyService } from '../../services/company.service';
import { UserService } from '../../../../shared/services/user.service';

@Component({
  selector: 'hb-company-user',
  templateUrl: './company-user.component.html',
  styleUrls: ['./company-user.component.scss']
})
export class CompanyUserComponent implements OnInit {
  addUserFormGroup!: FormGroup<ISignUpFormGroup>;
  showRoleError = false;
  userTypes = [
    { userType: userRoleConstants.companyAdmin, role: 'Admin' },
    { userType: userRoleConstants.companyUser, role: 'User' }
  ];
  roleList = [
    { name: 'Company Admin', value: 'COMPANY_ADMIN', checked: false },
    { name: 'HR Manager', value: 'HIRING_MANAGER', checked: false },
    { name: 'Internal Interviewer', value: 'INTERVIEWER_INTERNAL', checked: false },
  ]
  currentCompany!: ICompany | null;
  currentUser!: ICurrentUser | null;

  inviteUserForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, this.mailboxInUaValidator()]
    }),
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    userType: new FormControl('', {}),
    countryID: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    companyName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    companyID: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    invitationFrom: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })

  })

  loginData: any = localStorage.getItem('loginData')
  mailFormat: any = ''
  constructor(private commonService: CommonService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private candidateservice: CandidateSharedService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private companyService: CompanyService,
    private userService: UserService,
    private store: Store<IAppState>) { }

  roleChanged(roleValue: string, ev: any) {
    console.log(roleValue);
    console.log(ev);

    this.allRoles.forEach((role: any) => {
      if (role.companyRoleID == roleValue && role.checked) {
        role.checked = false;
      } else if (role.companyRoleID == roleValue) {
        role.checked = true;
      }
    });
    console.log(this.allRoles);
  }
  ngOnInit() {
    this.loginData = JSON.parse(this.loginData)
    let temp: any
    if (isPlatformBrowser(this.platformId)) {
      temp = localStorage.getItem('loginData')
      temp = JSON.parse(temp)
      this.mailFormat = temp.email.split('@')
      //console.log(this.mailFormat);
      if (this.mailFormat?.length > 1) {
        this.mailFormat = this.mailFormat[this.mailFormat.length - 1]
      }

      this.inviteUserForm.get('countryID')?.setValue(temp.countryID)
      this.inviteUserForm.get('companyName')?.setValue(temp.companyName)
      this.inviteUserForm.get('companyID')?.setValue(temp.companyID)
      this.inviteUserForm.get('invitationFrom')?.setValue(temp.userID)
    }
    combineLatest([
      this.store.pipe(select(selectCurrentCompany), take(1)),
      this.store.pipe(select(selectLoggedInUser), take(1))
    ]).subscribe(data => {
      this.currentCompany = data[0];
      this.currentUser = data[1];
    });

    this.addUserFormGroup = this.commonService.createSignUpForm();

    this.companyService.getallrolesandprivilege(this.loginData.companyID).subscribe({
      next: (res: any) => {
        this.allRoles = res.data
        this.allRoles = this.allRoles.map((e: any) => {
          let fo = { ...e }
          e.checked = false
          return fo
        })
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Role Fetch',
          detail: this.userService.getErrorMassage()
        });
      }
    })

  }
  allRoles: any


  mailboxInUaValidator(): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const email: string = control.value;
      const isValidEmail = Validators.email(control);
      if (isValidEmail) {
        return isValidEmail;
      }
      const validity = email.endsWith(`@${this.mailFormat}`);
      return validity ? null : { 'validity': true };
    };
  }

  addUser(): void {
    this.inviteUserForm.markAllAsTouched()
    let temp = JSON.parse(JSON.stringify(this.allRoles))
    temp = temp.filter((e: any) => {
      return e.checked
    })
    let roleVal: any = []
    temp.forEach((e: any) => {
      roleVal.push(e.companyRoleID)
    })
    console.log(roleVal);

    if (this.inviteUserForm.invalid) {
      return
    }

    if (roleVal.length == 0) {
      this.showRoleError = true
      return
    }


    let formObjetc: any = { ...this.inviteUserForm.value }
    formObjetc.CompanyRoleIDs = roleVal
    console.log(formObjetc);

    this.loadingService.showLoading();
    this.candidateservice.inviteUser(formObjetc).subscribe({
      next: (response) => {
        if (response?.statusCode === 200) {
          this.toastService.add({
            severity: 'success',
            summary: 'User Registration',
            detail: response?.message,
            life: 3000
          });
          this.loadingService.hideLoading();
          this.inviteUserForm.get('email')?.reset();
          this.inviteUserForm.get('firstName')?.reset();
          this.inviteUserForm.get('lastName')?.reset();
          this.inviteUserForm.get('userType')?.reset();
          window.history.back();
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'User Registration Error',
            detail: response.message
          });
          this.loadingService.hideLoading();
        }
      },
      error: (error) => {
        //console.log(error);
        let errMessage = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'User Registration Error',
          detail: errMessage ? errMessage : 'User Registration failed.'
        });
        this.loadingService.hideLoading();
      }
    });
  }

}
