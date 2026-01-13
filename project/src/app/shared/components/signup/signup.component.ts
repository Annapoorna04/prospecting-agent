import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { combineLatest, takeWhile } from 'rxjs';
import { pageTypeConstants, userRoleConstants, ALLOWED_COUNTRIES, COUNTRY_NAME_TO_ID_MAP } from '../../constants/shared.constants';
import { ICountry } from '../../models/master-data.model';
import { CandidateSharedService } from '../../services/candidate.service';
import { CommonService } from '../../services/common.service';
import { UserService } from '../../services/user.service';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { ICompany } from '../../../core/interfaces/company';
import { environment } from '../../../../environments/environment';
import { IAppState } from '../../../core/store/core.state';
import { selectCountries } from '../../../core/store/master-data/master-data.selectors';
import { selectCompanies } from '../../../core/store/company/company.selectors';
import { isPlatformBrowser } from '@angular/common';
import { isFreeEmailDomain } from '../../../data/free-email-domains.constants';
import { CountryService } from '../../../features/company/services/country.service';

@Component({
  selector: 'hb-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss']
})
export class SignupComponent implements OnInit {
  terms: boolean = false;
  showPassword: boolean = false;
  showConfirmPassword: boolean = false;
  countries: ICountry[] = [];
  companies: ICompany[] = [];
  pageType?: string = '';
  siteKey = environment.catpchaSiteKey;
  captchaChecked = false;
  pageTypes = pageTypeConstants;
  isAlive = true;
  invalidEmailError = false;
  signupType: string | null = null;
  isCanada: boolean = false;
  signupForm!: any
  selectedCountry: any = null;
  selectedPhoneCountry: any = null;
  selectedPhoneCode: any = null
  ciID = null;
  iid = null;
  cid = null;
  isPhoneValid: boolean = false;
  phoneTouched: boolean = false;
  countryPickerValid: boolean = false;
  phoneCountries: ICountry[] = [];
  selectedCountryObject: any;
  termsContent: string = '';
  constructor(private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private candidateService: CandidateSharedService,
    private store: Store<IAppState>,
    private toastService: MessageService,
    private commonService: CommonService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private loadingService: LoadingSpinnerService,
    private countryService: CountryService) {
    this.loadingService.hideLoading()
  }

  ngOnInit() {
    this.loadingService.showLoading()
    if (isPlatformBrowser(this.platformId)) {
      let data: any = localStorage.getItem('hiperbrains-state');
      if (data) {
        data = JSON.parse(data)
      }

      if (!data?.core?.masterData) {
        combineLatest([
          this.store.pipe(select(selectCountries), takeWhile(() => this.isAlive)),
          this.store.pipe(select(selectCompanies), takeWhile(() => this.isAlive))
        ]).subscribe((([countries, companies]) => {
          // Use CountryService for both main countries and phone countries to ensure UAE is included
          const countryList = this.countryService.GetCountryList();
          this.countries = countryList
            .filter((c: any) => ALLOWED_COUNTRIES.includes(c.Name))
            .sort((a: any, b: any) => a.Name.localeCompare(b.Name))
            .map((c: any) => ({
              label: c.Name,
              value: COUNTRY_NAME_TO_ID_MAP[c.Name] || c.Name, // Use country ID as value for backend compatibility
              countryID: COUNTRY_NAME_TO_ID_MAP[c.Name] || null,
              isoCode: c.ISOCode,
              ...c
            }));
          this.phoneCountries = countryList
            .filter((c: any) => ALLOWED_COUNTRIES.includes(c.Name))
            .sort((a: any, b: any) => a.Name.localeCompare(b.Name))
            .map((c: any) => ({
              label: `${c.CountryPhoneCode.trim()} ${c.ISOCode}`.trim(),
              value: c.CountryPhoneCode.trim(),
              ISOCode: c.ISOCode,
              ...c
            }));
          this.companies = companies.allCompanies;
          this.loadingService.hideLoading()
        }));
      }
      else {
        // Use CountryService for both main countries and phone countries to ensure UAE is included
        const countryList = this.countryService.GetCountryList();
        this.countries = countryList
          .filter((c: any) => ALLOWED_COUNTRIES.includes(c.Name))
          .sort((a: any, b: any) => a.Name.localeCompare(b.Name))
          .map((c: any) => ({
            label: c.Name,
            value: COUNTRY_NAME_TO_ID_MAP[c.Name] || c.Name, // Use country ID as value for backend compatibility
            countryID: COUNTRY_NAME_TO_ID_MAP[c.Name] || null,
            isoCode: c.ISOCode,
            ...c
          }));
        this.phoneCountries = countryList
          .filter((c: any) => ALLOWED_COUNTRIES.includes(c.Name))
          .sort((a: any, b: any) => a.Name.localeCompare(b.Name))
          .map((c: any) => ({
            label: `${c.CountryPhoneCode.trim()} ${c.ISOCode}`.trim(),
            value: c.CountryPhoneCode.trim(),
            ISOCode: c.ISOCode,
            ...c
          }));
      }
      // Fetch Terms and Conditions for Signup
      this.commonService.getTermsAndConditions('Signup')
        .subscribe((res: any) => {
          if (res?.data?.termsAndConditions) {
            this.termsContent = res.data.termsAndConditions;
          } else {
            this.termsContent = '';
          }
        });
    }
    this.pageType = this.route.snapshot.params['type'];

    if (this.pageType == 'candidate') {
      this.signupForm = this.commonService.createCandidateSignUpForm();
    }
    else {
      this.signupForm = this.commonService.createSignUpForm();
    }
    const userType = this.userService.getUserType(this.pageType ?? '');
    this.signupForm.controls.userType.setValue(userType);

    if (this.pageType === 'candidate' || this.pageType === 'interviewer') {
      const defaultPhoneCode = this.phoneCountries.find(
        c => ((c as any).CountryPhoneCode === '+1' || (c as any).value === '+1') && ((c as any).ISOCode === 'US' || ((c as any).label && (c as any).label.includes('US')))
      );
      if (defaultPhoneCode) {
        this.selectedPhoneCode = defaultPhoneCode;
        this.signupForm.get('phoneISDCode')?.setValue((defaultPhoneCode as any).value);
      }
    }

    const initialCountryID = this.signupForm.get('countryID')?.value;
    if (initialCountryID) {
      this.selectedCountry = this.countries.find(c => c.countryID === initialCountryID || (c as any).value === initialCountryID);
      this.selectedPhoneCountry = this.selectedCountry; // Set initial phone picker country to match
    }

    switch (this.pageType) {
      case pageTypeConstants.company:
        this.signupForm.controls.companyName.setValidators([Validators.required, Validators.maxLength(100), Validators.minLength(3)]);
        break;
      case pageTypeConstants.candidate:
        this.ciID = this.route.snapshot.queryParams['ciID'] ?? null;
        this.iid = this.route.snapshot.queryParams['iid'] ?? null;
        this.cid = this.route.snapshot.queryParams['cid'] ?? null;
        if (this.ciID && this.iid && this.cid) {
          this.signupType = 'SIGNUP_THROUGH_INVITE';
          this.signupForm.patchValue({
            email: this.route.snapshot.queryParams['email'],
            firstName: this.route.snapshot.queryParams['firstName'],
            lastName: this.route.snapshot.queryParams['lastName'],
            userType: this.route.snapshot.queryParams['userType']
          });
        }
        break;
    }

    this.signupForm.get('countryID')?.valueChanges.pipe(takeWhile(() => this.isAlive)).subscribe((newValue: any) => {
      if (this.pageType == 'candidate') {
        let temp = [...this.countries]
        temp = temp.filter((e: any) => {
          return e.countryID == newValue
        })
        if (temp[0].countryName == 'Canada') {
          this.isCanada = true;
        } else {
          this.isCanada = false;
        }
      }
    })
  }

  ngAfterViewInit() {
    this.loadingService.showLoading()
    setTimeout(() => {
      this.signupForm?.get('lastName')?.setValue(null)
      this.signupForm?.get('password')?.setValue(null)
      this.signupForm?.get('lastName')?.markAsUntouched();
      this.signupForm?.get('password')?.markAsUntouched();
      this.signupForm?.get('lastName')?.markAsPristine();
      this.signupForm?.get('password')?.markAsPristine();
      this.loadingService.hideLoading()
    }, 1000)
  }

  updateValue(e: any) {
    this.phoneTouched = true;
    this.signupForm?.get('mobile')?.setValue(e.number)
    this.signupForm?.get('phoneISDCode')?.setValue(e.countryCode)

    this.countryPickerValid = e.validNumber;
    
    let isValidPhone = e.validNumber;
    const phoneNumber = e.number?.toString().trim();
    const indianPhonePattern = /^[6-9]\d{9}$/;
    const isIndianNumber = phoneNumber && indianPhonePattern.test(phoneNumber);
    
    if (e.countryCode == '+91') {

      if (phoneNumber && !indianPhonePattern.test(phoneNumber)) {
        isValidPhone = false;
      }
    } else if (isIndianNumber) {
      isValidPhone = false;
    }
    this.isPhoneValid = isValidPhone;
  }

  signUp(): void {
    this.loadingService.showLoading();
    if ((this.pageType === 'candidate' || this.pageType === 'interviewer') && !this.isPhoneValid) {
      this.loadingService.hideLoading();
      this.toastService.add({
        severity: 'error',
        summary: 'Invalid Phone Number',
        detail: 'Please enter a valid phone number that matches the selected country code.',
        life: 3000
      });
      return;
    }
    if (this.signupForm.valid) {
      if (this.signupType === 'SIGNUP_THROUGH_INVITE') {
        this.signupThroughInvite();
      } else {
        if (this.pageType === 'interviewer') {
          let countryID = this.signupForm.value.countryID;
          if (typeof countryID === 'object') {
            countryID = countryID.countryID || countryID.value;
          }
          this.signupForm.get('countryID').setValue(
            countryID !== undefined && countryID !== null && countryID !== '' ? Number(countryID) : null
          );
          this.userService.interviewerSignUp(this.signupForm).subscribe({
            next: (response) => {
              if (response?.statusCode === 200) {
                this.toastService.add({
                  severity: 'success',
                  summary: 'User Registration',
                  detail: response?.message,
                  life: 3000
                });
                this.router.navigate(['verify-email'], { queryParams: { email: this.signupForm.get('email')?.value } });
              } else {

                this.toastService.add({
                  severity: 'error',
                  summary: 'User Registration Error',
                  detail: this.userService.getErrorMassage()
                });
                this.loadingService.hideLoading();
              }
            },
            error: (error) => {
              this.toastService.add({
                severity: 'error',
                summary: 'User Registration Error',
                detail: this.userService.getErrorMassage()
              });
              this.loadingService.hideLoading();
            }
          });
        } else if (this.pageType === 'candidate') {
          // Build correct payload for candidate
          const formValue = { ...this.signupForm.value };
          const countryID = typeof formValue.countryID === 'object' ? formValue.countryID.countryID || formValue.countryID.value : formValue.countryID;
          const phoneISDCode = formValue.phoneISDCode || '';
          const mobile = formValue.mobile || '';
          const payload = {
            ...formValue,
            countryID: Number(countryID),
            mobile: `${phoneISDCode}-${mobile}`,
            cid: 0,
            invitationFrom: 0
          };
          this.userService.candidatesignUp(payload).subscribe({
            next: (response) => {
              if (response?.statusCode === 200) {
                this.toastService.add({
                  severity: 'success',
                  summary: 'User Registration',
                  detail: response?.message,
                  life: 3000
                });
                this.router.navigate(['verify-email'], { queryParams: { email: this.signupForm.get('email')?.value } });
              } else {
                this.toastService.add({
                  severity: 'error',
                  summary: 'User Registration Error',
                  detail: this.userService.getErrorMassage()
                });
                this.loadingService.hideLoading();
              }
            },
            error: (error) => {
              this.toastService.add({
                severity: 'error',
                summary: 'User Registration Error',
                detail: this.userService.getErrorMassage()
              });
              this.loadingService.hideLoading();
            }
          });
        } else {
          let countryID = this.signupForm.value.countryID;
          if (typeof countryID === 'object') {
            countryID = countryID.countryID || countryID.value;
          }
          this.signupForm.get('countryID').setValue(
            countryID !== undefined && countryID !== null && countryID !== '' ? Number(countryID) : null
          );
          this.userService.signUp(this.signupForm).subscribe({
            next: (response) => {
              if (response?.statusCode === 200) {
                this.toastService.add({
                  severity: 'success',
                  summary: 'User Registration',
                  detail: response?.message,
                  life: 3000
                });
                this.router.navigate(['verify-email'], { queryParams: { email: this.signupForm.get('email')?.value } });
              } else {

                this.toastService.add({
                  severity: 'error',
                  summary: 'User Registration Error',
                  detail: this.userService.getErrorMassage()
                });
                this.loadingService.hideLoading();
              }
            },
            error: (error) => {

              this.toastService.add({
                severity: 'error',
                summary: 'User Registration Error',
                detail: this.userService.getErrorMassage()
              });
              this.loadingService.hideLoading();
            }
          });
        }
      }

    }
  }

  signupThroughInvite() {
    const pass = this.signupForm.get('password')?.value as string;
    const candidate = {
      email: this.signupForm.get('email')?.value,
      password: this.signupForm.get('password')?.value,
      firstName: this.signupForm.get('firstName')?.value,
      lastName: this.signupForm.get('lastName')?.value,
      userType: userRoleConstants.candidate,
      countryID: this.signupForm.get('countryID')?.value,
      ciID: this.ciID,
      iid: this.iid,
      cid: this.cid
    };

    this.candidateService.registerThroughInvite(candidate).subscribe(response => {
      if (response.statusCode === 200) {
        this.toastService.add({
          severity: 'success',
          summary: 'Candidate Registration',
          detail: response?.message,
          life: 3000
        });
        this.router.navigate(['login', 'candidate']);
      }
    });
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  validate(event: any) {
    this.invalidEmailError = this.pageType === pageTypeConstants.company && isFreeEmailDomain(event?.target.value);
  }

  showResponse(event: any) {
    this.captchaChecked = true;
  }



  visible: boolean = false;

  showDialog() {
    this.visible = true;
    this.terms = true;
    // No need to fetch here, already fetched on init
  }
  agreeToTerms() {
    this.terms = true;
    this.signupForm.get('terms')?.setValue(true); // Ensure checkbox is checked
    this.visible = false;
  }

  ngOnDestroy() {
    this.isAlive = false;
  }

  candidateSignUp() {
    if (this.signupForm.valid) {
      this.loadingService.showLoading()
      let formObject = <any>{ ...this.signupForm.value }
      formObject.cid = 0
      formObject.invitationFrom = 0
      formObject.mobile = `${formObject.phoneISDCode}-${formObject.mobile}`

      this.candidateService.registerThroughInvite(formObject).subscribe({
        next: (response: any) => {
          if (response.statusCode === 200) {
            this.loadingService.hideLoading()
            this.toastService.add({
              severity: 'success',
              summary: 'Candidate Registration',
              detail: response?.message,
              life: 3000
            });
            this.router.navigate(['verify-email'], { queryParams: { email: this.signupForm.get('email')?.value } });

          }
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Candidate Registration',
            detail: this.userService.getErrorMassage(),
            life: 3000
          });
          this.loadingService.hideLoading()
        }
      });

    }
  }

  goToLogin() {
    if (this.pageType) {
      this.router.navigate(['/login', this.pageType]);
    } else {
      this.router.navigate(['/']);
    }
  }

  onCountrySelected(selected: any) {
    let countryID: any = null;
    if (selected) {
      if (typeof selected === 'object') {
        countryID = selected.countryID || selected.value || selected.id || null;
      } else {
        countryID = selected;
      }
    }
    if (countryID !== null && countryID !== undefined && countryID !== '') {
      this.signupForm.get('countryID').setValue(Number(countryID));
    } else {
      this.signupForm.get('countryID').setValue(null);
    }
    this.selectedCountry = selected;
    this.selectedCountryObject = selected;
  }

  onPhoneCountrySelected(selected: any) {
    this.selectedPhoneCountry = selected;
  }

  onPhoneCodeChange(selected: any) {
    this.signupForm.get('phoneISDCode').setValue(selected.value);
    this.signupForm.get('mobile').setValue(''); // Clear phone number field
    this.selectedPhoneCode = selected;
  }

  onPhoneInput(event: any): void {
    const input = event.target.value.replace(/\D/g, '').slice(0, 10);
    this.signupForm.get('mobile').setValue(input, { emitEvent: false });
  }

  allowOnlyLetters(event: KeyboardEvent): boolean {
    const allowedRegex = /^[a-zA-Z\s'-]$/;
    const inputChar = event.key;
    if (!allowedRegex.test(inputChar)) {
      event.preventDefault();
      return false;
    }
    return true;
  }
}
