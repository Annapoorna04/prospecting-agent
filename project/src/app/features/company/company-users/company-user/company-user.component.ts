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
// import { UserService } from '../../../../shared/services/user.service';
import { CompanyService, IRoleAndPrivilege } from '../../services/company.service';
import { UserService } from '../../../../shared/services/user.service';

@Component({
  selector: 'hb-company-user',
  templateUrl: './company-user.component.html',
  styleUrls: ['./company-user.component.scss']
})
export class CompanyUserComponent implements OnInit {
  adminId: number | null | undefined = null;
  addUserFormGroup!: FormGroup<ISignUpFormGroup>;
  showRoleError = false;
  // userTypes = [
  //   { userType: userRoleConstants.companyAdmin, role: 'Admin' },
  //   { userType: userRoleConstants.companyUser, role: 'User' }
  // ];
  roleList: IRoleAndPrivilege[] | [] = [
    // { name: 'Company Admin', value: 'COMPANY_ADMIN', checked: false },
    // { name: 'HR Manager', value: 'HIRING_MANAGER', checked: false },
    // { name: 'Internal Interviewer', value: 'INTERVIEWER_INTERNAL', checked: false },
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
    companyRoleIDs: new FormControl<Array<number>>([], { validators: [Validators.required] }),
    userType: new FormControl<string | null>('COMPANY_USER', {
      nonNullable: true,
      validators: [Validators.required]
    }),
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

  roleChanged(ev: Event, role: any) {
    const isChecked = (ev.target as HTMLInputElement).checked;
    let compRoleIds: Array<number> = this.inviteUserForm.get("companyRoleIDs")?.value || [];
    if (!isChecked) {
      compRoleIds = compRoleIds.filter(id => id !== role.companyRoleID);
      this.inviteUserForm.patchValue({
        companyRoleIDs: compRoleIds,
        userType: (this.adminId && compRoleIds.includes(this.adminId)) ? 'COMPANY_ADMIN' : 'COMPANY_USER'
      })
      console.log({ compRoleIds, companyRoleID: role.companyRoleID })
      this.showRoleError = !compRoleIds.length;
      return;
    }
    // if(!compRoleIds.includes(role.companyRoleID)) 
    compRoleIds = [...compRoleIds, role.companyRoleID];
    this.inviteUserForm.patchValue({
      companyRoleIDs: compRoleIds,
      userType: (this.adminId && compRoleIds.includes(this.adminId)) ? 'COMPANY_ADMIN' : 'COMPANY_USER'
    });
    // console.log({compRoleIds,companyRoleID:role.companyRoleID})
    // return
    this.showRoleError = !compRoleIds.length;
    // console.log()
    // console.log({inviteUserForm:this.inviteUserForm.value.userType,ev: (ev.target as HTMLInputElement).checked},roleValue)


    // this.roleList.forEach(role => {
    //   if (role?.companyRoleID !== roleValue) {
    //     // role.checked = false;
    //   } else {
    //     // role.checked = ev.target.checked;
    //     // if(role.checked!==true) {
    //     //   this.showRoleError = true;
    //     // } else {
    //     //   this.showRoleError = false;
    //       this.inviteUserForm.patchValue({
    //         // userType: roleValue
    //       })
    //     // }
    //   }
    // });
  }
  ngOnInit() {
    if (this.loginData)
      this.loginData = JSON.parse(this.loginData)
    let temp: any
    if (isPlatformBrowser(this.platformId)) {
      temp = localStorage.getItem('loginData')
      if (temp)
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
    this.loadingService.showLoading();
    this.companyService.getallrolesandprivilege(temp.companyID).subscribe({
      next: (res) => {
        this.roleList = res.data;
        this.adminId = this.roleList.find((data) => data.companyRoleName === 'COMPANY ADMIN')?.companyRoleID;

        this.roleList = this.roleList.filter((e: any) => {
          return e?.companyRoleName != "COMPANY ADMIN"
        })

        this.loadingService.hideLoading();
      }, error: (err: Error) => {
        this.roleList = [];
        this.loadingService.hideLoading();
      }
    })

    this.addUserFormGroup = this.commonService.createSignUpForm();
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
    // console.log({payload: this.inviteUserForm.value,adminId:this.adminId});
    // return;

    this.inviteUserForm.markAllAsTouched()
    if (this.inviteUserForm.invalid) {
      if (!this.inviteUserForm.value.companyRoleIDs?.length) this.showRoleError = true
      return
    }
    this.loadingService.showLoading();
    let formObject: any = { ...this.inviteUserForm?.value }
    formObject.IsPrivilegeModified = this.inviteUserForm.value?.companyRoleIDs && this.inviteUserForm.value?.companyRoleIDs?.length > 1 ? true : false

    // console.log(formObject);
    
    this.candidateservice.inviteUser(this.inviteUserForm.value).subscribe({
      next: (response) => {
        if (response?.statusCode === 200) {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'User Registration',
            detail: response?.message,
            life: 3000
          });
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