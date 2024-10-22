import { Store } from '@ngrx/store';
import { Router } from '@angular/router';
import { Component } from '@angular/core';
import { MessageService } from 'primeng/api';
import { IAppState } from '../../../core/store/core.state';
import { CompanyService } from '../services/company.service';
import { ICountry } from '../../../shared/models/master-data.model';
import { UserService } from '../../../shared/services/user.service';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { selectCountries } from '../../../core/store/master-data/master-data.selectors';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { validateEmailWithTwoDotsMax } from '../../../shared/validators/email-validators';

@Component({
  selector: 'hb-invite-jobseekers',
  templateUrl: './invite-jobseekers.component.html',
  styleUrl: './invite-jobseekers.component.scss'
})
export class InviteJobseekersComponent {

  inviteJobseekersForm = new FormGroup({
    invitationTo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.pattern('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'), validateEmailWithTwoDotsMax]
    }),
    invitationFrom: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    userType: new FormControl<string | null>(null, {
      nonNullable: true
    }),
    status: new FormControl(''),
    sentDate: new FormControl(new Date(), {
      nonNullable: true,
      validators: [Validators.required]
    }),
    expiryDate: new FormControl(''),
    createdBy: new FormControl(''),
    createdDate: new FormControl(new Date(), {
      nonNullable: true,
      validators: [Validators.required]
    }),
    isActive: new FormControl(true, {
      nonNullable: true,
      validators: [Validators.required]
    }),
    countryID: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
  })

  loginData: any;
  countries: ICountry[] | any = [];

  constructor(
    private router: Router,
    private store: Store<IAppState>,
    private userService: UserService,
    private toastService: MessageService,
    private companyService: CompanyService,
    private loadingService: LoadingSpinnerService,
  ) {}

  ngOnInit() {
    this.loginData = this.userService.getLoginData()
    this.inviteJobseekersForm.get('invitationFrom')?.setValue(this.loginData.userID)
    this.inviteJobseekersForm.get('createdBy')?.setValue(this.loginData.email)
    this.inviteJobseekersForm.get('userType')?.setValue('CANDIDATE')
    this.store.select(selectCountries).subscribe(countries => {
      this.countries = countries
    })
  }

  inviteJobseekers(){
    let payload = {
      companyID: this.loginData?.companyID,
      companyName: this.loginData?.companyName,
      countryID: this.inviteJobseekersForm.get('countryID')?.value,
      invitation: this.inviteJobseekersForm.value
    }
    this.loadingService.showLoading();
    this.companyService.inviteCandidate(payload).subscribe({
      next: (res: any) => {
        if(res.success){
          this.loadingService.hideLoading()
          setTimeout(() => {
            this.toastService.add({
              severity: 'success',
              summary: 'Success - Invite Jobseekers',
              detail: res.message
            })
          });
          this.router.navigate(['/company/dashboard']);
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading()
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Invite Jobseekers',
          detail: this.userService.getErrorMassage()
        })
      }
    })
  }

}
