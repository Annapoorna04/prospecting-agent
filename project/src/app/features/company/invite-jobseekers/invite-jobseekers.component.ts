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
import { takeWhile } from 'rxjs';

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
      validators: [Validators.required, Validators.minLength(3)]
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
    mobile: new FormControl(''),
    phoneISDCode: new FormControl(null, [Validators.required]),
  })

  loginData: any;
  countries: ICountry[] | any = [];
  isPhoneValid: boolean = true;
  selectedCountry: any = null
  isAlive: boolean = true;
  isCanada: boolean = false;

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

    this.inviteJobseekersForm.get('countryID')?.valueChanges.pipe(takeWhile(() => this.isAlive)).subscribe((newValue: any) => {
        let temp = [...this.countries]
        temp = temp.filter((e: any) => {
          return e.countryID == newValue
        })
        this.selectedCountry = temp[0].isdCode
        if(temp[0].countryName == 'Canada'){
          this.isCanada = true;
        } else {
          this.isCanada = false;
        }
    })
  }

  inviteJobseekers(){
    let payload = {
      companyID: this.loginData?.companyID,
      companyName: this.loginData?.companyName,
      countryID: this.inviteJobseekersForm.get('countryID')?.value,
      mobile: `${this.inviteJobseekersForm.get('phoneISDCode')?.value}-${this.inviteJobseekersForm.get('mobile')?.value}`,
      phoneISDCode: this.inviteJobseekersForm.get('phoneISDCode')?.value,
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

  updateValue(e: any) {
    this.inviteJobseekersForm?.get('mobile')?.setValue(e.number)
    this.inviteJobseekersForm?.get('phoneISDCode')?.setValue(e.countryCode)
    const digits = (e.number ?? '').replace(/\D/g, '')
    this.isPhoneValid = e.countryCode === '+971'
      ? (digits.length === 9 || (digits.length === 10 && digits.startsWith('0')))
      : digits.length === 10
  }

}
