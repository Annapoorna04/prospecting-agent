import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { combineLatest, takeWhile } from 'rxjs';
import { MessageConstants, pageTypeConstants, userRoleConstants } from '../../constants/shared.constants';
import { ICountry } from '../../models/master-data.model';
import { ISignUpFormGroup } from '../../models/signup-model';
import { CandidateSharedService } from '../../services/candidate.service';
import { CommonService } from '../../services/common.service';
import { UserService } from '../../services/user.service';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { ICompany } from '../../../core/interfaces/company';
import { environment } from '../../../../environments/environment';
import { IAppState } from '../../../core/store/core.state';
import { selectCountries } from '../../../core/store/master-data/master-data.selectors';
import { selectCompanies } from '../../../core/store/company/company.selectors';
import { isFreeEmailDomain } from '../../../../data/free-email-domains.constants';

@Component({
  selector: 'hb-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss']
})
export class SignupComponent implements OnInit, OnDestroy {
  terms: boolean = false;
  showPassword: boolean = true;
  showConfirmPassword: boolean = true;
  countries: ICountry[] = [];
  companies: ICompany[] = [];
  pageType?: string = '';
  siteKey = environment.catpchaSiteKey;
  captchaChecked = false;
  pageTypes = pageTypeConstants;
  isAlive = true;
  invalidEmailError = false;
  signupType: string | null = null;

  signupForm!: FormGroup<ISignUpFormGroup>; 

  ciID = null;
  iid = null;
  cid = null;

  constructor(private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private candidateService: CandidateSharedService,
    private store: Store<IAppState>,
    private toastService: MessageService,
    private commonService: CommonService,
    private loadingService: LoadingSpinnerService) { 
      this.loadingService.hideLoading()
    }

  ngOnInit() {
    combineLatest([
      this.store.pipe(select(selectCountries), takeWhile(() => this.isAlive)),
      this.store.pipe(select(selectCompanies), takeWhile(() => this.isAlive))
    ]).subscribe((([countries, companies]) => {
      this.countries = countries ?? [];
      this.companies = companies.allCompanies;
    }));

    this.signupForm = this.commonService.createSignUpForm();
    this.pageType = this.route.snapshot.params['type'];
    const userType = this.userService.getUserType(this.pageType ?? '');
    this.signupForm.controls.userType.setValue(userType);

    switch( this.pageType ) {
      case pageTypeConstants.company:
        this.signupForm.controls.companyName.setValidators([Validators.required, Validators.maxLength(100), Validators.minLength(3)]);
        break;
      case pageTypeConstants.candidate:
        this.ciID = this.route.snapshot.queryParams['ciID'] ?? null;
        this.iid = this.route.snapshot.queryParams['iid'] ?? null;
        this.cid = this.route.snapshot.queryParams['cid'] ?? null;
        if ( this.ciID && this.iid && this.cid ) {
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
  }

  signUp(): void {
    console.log('Signup', this.signupForm.value);
    // Show the loading spinner
  this.loadingService.showLoading();
    if (this.signupForm.valid) {
      if ( this.signupType === 'SIGNUP_THROUGH_INVITE' ) {
        console.log('Signing-up through invite:', this.signupForm.value);
        this.signupThroughInvite();
      } else {
        console.log('Self-Signup:',this.pageType, this.signupForm.value);
        if ( this.pageType === 'interviewer' ) {
          console.log('Interviewer Self-Signup:', this.signupForm.value);
          this.userService.interviewerSignUp(this.signupForm).subscribe({
            next: (response) => {
              console.log('Interviewer Sign Up Response:', response);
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
        }else if(this.pageType === 'candidate'){
          this.userService.candidatesignUp(this.signupForm).subscribe({
            next: (response) => {
              console.log('Interviewer Sign Up Response:', response);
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
         }else {
          this.userService.signUp(this.signupForm).subscribe({
            next: (response) => {
              console.log('Sign Up Response:', response);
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
                  detail: 'User Registration failed.'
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
    // this.signupForm.controls.password.setValue(this.userService.encrypt('Password-123'));
    const pass = this.signupForm.get('password')?.value as string;
    const candidate = {
      email: this.signupForm.get('email')?.value,
      password: this.signupForm.get('password')?.value,
      // password: this.userService.encrypt(pass),
      firstName: this.signupForm.get('firstName')?.value,
      lastName: this.signupForm.get('lastName')?.value,
      userType: userRoleConstants.candidate,
      countryID: this.signupForm.get('countryID')?.value,
      ciID: this.ciID,
      iid: this.iid,
      cid: this.cid
    };

    this.candidateService.registerThroughInvite(candidate).subscribe(response => {
      console.log('Candidate Register Response', response);
      if ( response.statusCode === 200 ) {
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
    console.log(event);
    this.captchaChecked = true;


    // ====== TODO: Need to implement this captcha in PROD site =====
    // this.userService.validateCaptcha(event.response).subscribe({
    //   next: (verificationResult) => {
    //     this.captchaChecked = verificationResult.success;
    //   }
    // });
  }

  ngOnDestroy(): void {
    this.isAlive = false;
  }

  visible: boolean = false;
  isTermsChecked: boolean = false;

  showDialog() {
    this.visible = true; 
    this.isTermsChecked = true;  
  }
  agreeToTerms() {
    this.isTermsChecked = true;
    this.visible = false;
  }
}
