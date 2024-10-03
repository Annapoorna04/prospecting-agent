import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { CommonService } from '../../../shared/services/common.service';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CompanyService } from '../services/company.service';
import { UserService } from '../../../shared/services/user.service';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { ICountry } from '../../../shared/models/master-data.model';
import { selectCountries } from '../../../core/store/master-data/master-data.selectors';
import { Router } from '@angular/router';
import { validateEmailWithTwoDotsMax } from '../../../shared/validators/email-validators';

@Component({
  selector: 'hb-invite-freelancers',
  templateUrl: './invite-freelancers.component.html',
  styleUrl: './invite-freelancers.component.scss'
})
export class InviteFreelancersComponent {

  inviteFreelancersForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.pattern('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'), validateEmailWithTwoDotsMax]
    }),
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    companyRoleIDs: new FormControl<Array<number>>([]),
    userType: new FormControl<string | null>(null, {
      nonNullable: true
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
    }),
    isPrivilegeModified: new FormControl(false, {
      nonNullable: true,
      validators: [Validators.required]
    }),
    fromBulkUpload: new FormControl(false, {
      nonNullable: true,
      validators: [Validators.required]
    })

  })

  loginData: any;
  countries: ICountry[] | any = [];


  constructor(
    private router: Router,
    private store: Store<IAppState>,
    private userService: UserService,
    private commonService: CommonService,
    private toastService: MessageService,
    private companyService: CompanyService,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {

  }

  ngOnInit() {
    this.loginData = this.userService.getLoginData()
    this.inviteFreelancersForm.get('companyName')?.setValue(this.loginData.companyName)
    this.inviteFreelancersForm.get('companyID')?.setValue(this.loginData.companyID)
    this.inviteFreelancersForm.get('invitationFrom')?.setValue(this.loginData.userID)

    this.store.select(selectCountries).subscribe(countries => {
      this.countries = countries
    })
  }

  inviteFreelancers() {
    console.log(this.inviteFreelancersForm.value)
    this.loadingService.showLoading();
    this.companyService.inviteexternalinterviewer(this.inviteFreelancersForm.value).subscribe({
      next: (res: any) => {
        if(res.success){
          this.loadingService.hideLoading()
          setTimeout(() => {
            this.toastService.add({
              severity: 'success',
              summary: 'Success - Invite Freelancers',
              detail: res.message
            })
          });
          this.router.navigate(['/company/dashboard']);
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading()
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Invite Freelancers',
          detail: this.userService.getErrorMassage()
        })
      }
    })
  }

}
