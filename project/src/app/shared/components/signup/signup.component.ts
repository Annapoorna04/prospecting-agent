import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID, Renderer2 } from '@angular/core';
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
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { isFreeEmailDomain } from '../../../data/free-email-domains.constants';
declare var grecaptcha: any;
@Component({
  selector: 'hb-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss']
})
export class SignupComponent implements OnInit {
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

  signupForm!: any
  selectedCountry: any = null
  ciID = null;
  iid = null;
  cid = null;
  isPhoneValid: boolean = false;
  constructor(private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private candidateService: CandidateSharedService,
    private store: Store<IAppState>,
    private toastService: MessageService,
    private commonService: CommonService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private loadingService: LoadingSpinnerService) {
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
          this.countries = countries ?? [];
          this.companies = companies.allCompanies;
          this.loadingService.hideLoading()
        }));
        //console.log(this.countries);
      }
      else {
        this.countries = data?.core?.masterData?.countries;
      }
    }

    this.pageType = this.route.snapshot.params['type'];

    if (this.pageType == 'candidate') {
      this.signupForm = this.commonService.createCandidateSignUpForm();
    }
    else {
      this.signupForm = this.commonService.createSignUpForm();
    }
    // this.signupForm.reset()
    const userType = this.userService.getUserType(this.pageType ?? '');
    this.signupForm.controls.userType.setValue(userType);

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
        //console.log(newValue);
        let temp = [...this.countries]
        temp = temp.filter((e: any) => {
          return e.countryID == newValue
        })
        //console.log(temp);
        this.selectedCountry = temp[0].isdCode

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
      //console.log("sign up value", this.signupForm.value);
      this.loadingService.hideLoading()
    }, 1000)
  }

  updateValue(e: any) {
    //console.log(e);

    this.signupForm?.get('mobile')?.setValue(e.number)
    this.signupForm?.get('phoneISDCode')?.setValue(e.countryCode)
    this.isPhoneValid = e.validNumber
  }
  signUp(): void {
    //console.log('Signup', this.signupForm.value);
    // Show the loading spinner
    this.loadingService.showLoading();
    if (this.signupForm.valid) {

      // grecaptcha.ready(() => {
      //   grecaptcha.execute( window.location.hostname == 'localhost' ? environment.captcha_site_key.localhost : environment.captcha_site_key.qa, { action: 'register' }).then((token: string) => {
      //     this.userService.verifyRecaptcha(token).subscribe((res: any) => {
      //       if (res?.success) {
      if (this.signupType === 'SIGNUP_THROUGH_INVITE') {
        //console.log('Signing-up through invite:', this.signupForm.value);
        this.signupThroughInvite();
      } else {
        //console.log('Self-Signup:', this.pageType, this.signupForm.value);
        if (this.pageType === 'interviewer') {
          //console.log('Interviewer Self-Signup:', this.signupForm.value);
          this.userService.interviewerSignUp(this.signupForm).subscribe({
            next: (response) => {
              //console.log('Interviewer Sign Up Response:', response);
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
          this.userService.candidatesignUp(this.signupForm.value).subscribe({
            next: (response) => {
              //console.log('Interviewer Sign Up Response:', response);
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
          this.userService.signUp(this.signupForm).subscribe({
            next: (response) => {
              //console.log('Sign Up Response:', response);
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
      // } else {
      //   this.toastService.add({
      //     severity: 'error',
      //     summary: 'Captcha Verification Error, Please try again in sometime'
      //   });
      // }
      //     });
      //   });
      // });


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
      //console.log('Candidate Register Response', response);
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
    //console.log(event);
    this.captchaChecked = true;


    // ====== TODO: Need to implement this captcha in PROD site =====
    // this.userService.validateCaptcha(event.response).subscribe({
    //   next: (verificationResult) => {
    //     this.captchaChecked = verificationResult.success;
    //   }
    // });
  }



  visible: boolean = false;

  showDialog() {
    this.visible = true;
    this.terms = true;
  }
  agreeToTerms() {
    this.terms = true;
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

      //console.log(formObject);
      //console.log(formObject);

      this.candidateService.registerThroughInvite(formObject).subscribe({
        next: (response: any) => {
          //console.log('Candidate Register Response', response);
          if (response.statusCode === 200) {
            this.loadingService.hideLoading()
            this.toastService.add({
              severity: 'success',
              summary: 'Candidate Registration',
              detail: response?.message,
              life: 3000
            });
            // this.router.navigate(['login', 'candidate']);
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

}
