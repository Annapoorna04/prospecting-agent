import { Component, Inject, OnInit, PLATFORM_ID, Output, EventEmitter } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { combineLatest, take } from 'rxjs';
import { ICompany } from '../../../../core/interfaces/company';
import { ICurrentUser } from '../../../../core/interfaces/current-user';
import { selectCurrentCompany } from '../../../../core/store/company/company.selectors';
import { selectLoggedInUser } from '../../../../core/store/core.selectors';
import { IAppState } from '../../../../core/store/core.state';
import { ISignUpFormGroup } from '../../../../shared/models/signup-model';
import { CommonService } from '../../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { isPlatformBrowser } from '@angular/common';
import { CandidateSharedService } from '../../../../shared/services/candidate.service';
import { CompanyService, IRoleAndPrivilege } from '../../services/company.service';
import { Router } from '@angular/router';

@Component({
  selector: 'hb-company-user',
  templateUrl: './company-user.component.html',
  styleUrls: ['./company-user.component.scss']
})
export class CompanyUserComponent implements OnInit {
  @Output() userCreated = new EventEmitter<void>();
  @Output() dialogClosed = new EventEmitter<void>();
  adminId: number | null | undefined = null;
  addUserFormGroup!: FormGroup<ISignUpFormGroup>;
  showRoleError = false;
  roleList: IRoleAndPrivilege[] | [] = []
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
      validators: [Validators.required, Validators.minLength(3)]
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
    private router: Router,
    private store: Store<IAppState>) { }

  onRoleChange(selectedValue: any) {
    if (selectedValue && selectedValue !== null && selectedValue !== undefined) {
      let roleId: number;
      
      // Handle both object and direct ID values
      if (typeof selectedValue === 'object' && selectedValue.companyRoleID) {
        roleId = selectedValue.companyRoleID;
      } else if (typeof selectedValue === 'number') {
        roleId = selectedValue;
      } else {
        roleId = parseInt(selectedValue);
      }
      
      if (!isNaN(roleId) && roleId > 0) {
        this.inviteUserForm.patchValue({
          companyRoleIDs: [roleId],
          userType: (this.adminId && roleId === this.adminId) ? 'COMPANY_ADMIN' : 'COMPANY_USER'
        });
        this.showRoleError = false;
      } else {
        this.inviteUserForm.patchValue({
          companyRoleIDs: [],
          userType: 'COMPANY_USER'
        });
        this.showRoleError = true;
      }
    } else {
      this.inviteUserForm.patchValue({
        companyRoleIDs: [],
        userType: 'COMPANY_USER'
      });
      this.showRoleError = true;
    }
  }

  roleChanged(ev: Event, role: any) {
    const isChecked = (ev.target as HTMLInputElement).checked;
    let compRoleIds: Array<number> = this.inviteUserForm.get("companyRoleIDs")?.value || [];
    if (!isChecked) {
      compRoleIds = compRoleIds.filter(id => id !== role.companyRoleID);
      this.inviteUserForm.patchValue({
        companyRoleIDs: compRoleIds,
        userType: (this.adminId && compRoleIds.includes(this.adminId)) ? 'COMPANY_ADMIN' : 'COMPANY_USER'
      })
      this.showRoleError = !compRoleIds.length;
      return;
    }
    compRoleIds = [...compRoleIds, role.companyRoleID];
    this.inviteUserForm.patchValue({
      companyRoleIDs: compRoleIds,
      userType: (this.adminId && compRoleIds.includes(this.adminId)) ? 'COMPANY_ADMIN' : 'COMPANY_USER'
    });
    this.showRoleError = !compRoleIds.length;
  }

  closeDialog() {
    this.dialogClosed.emit();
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
    this.companyService.getallrolesandprivilege(temp.companyID).subscribe({
      next: (res) => {
        this.roleList = res.data;
        this.adminId = this.roleList.find((data) => data.companyRoleName === 'COMPANY ADMIN')?.companyRoleID;

        this.roleList = this.roleList.filter((e: any) => {
          return e?.companyRoleName != "COMPANY ADMIN"
        })
      }, error: (err: Error) => {
        this.roleList = [];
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
      const validity = email?.toLowerCase().endsWith(`@${this.mailFormat?.toLowerCase()}`);
      return validity ? null : { 'validity': true };
    };
  }

  addUser(): void {
    this.inviteUserForm.markAllAsTouched()
    if (this.inviteUserForm.invalid) {
      if (!this.inviteUserForm.value.companyRoleIDs?.length) this.showRoleError = true
      return
    }
    this.loadingService.showLoading();
    let formObject: any = { ...this.inviteUserForm?.value }
    
    // Ensure companyRoleIDs is always an array and filter out any null values
    if (formObject.companyRoleIDs) {
      formObject.companyRoleIDs = formObject.companyRoleIDs.filter((id: any) => id !== null && id !== undefined);
    } else {
      formObject.companyRoleIDs = [];
    }
    
    formObject.IsPrivilegeModified = this.inviteUserForm.value?.companyRoleIDs && this.inviteUserForm.value?.companyRoleIDs?.length > 1 ? true : false
    this.candidateservice.inviteUser(formObject).subscribe({
      next: (response) => {
        if (response?.statusCode === 200) {
          this.loadingService.hideLoading();
          this.inviteUserForm.get('email')?.reset();
          this.inviteUserForm.get('firstName')?.reset();
          this.inviteUserForm.get('lastName')?.reset();
          this.inviteUserForm.get('companyRoleIDs')?.reset();
          this.inviteUserForm.get('userType')?.reset();
          this.userCreated.emit();
          setTimeout(() => {
            this.toastService.add({
              severity: 'success',
              summary: 'Success - User Registration',
              detail: response?.message,
            });
          })
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Error - User Registration Error',
            detail: response.message
          });
        }
      },
      error: (error) => {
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