import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { combineLatest, takeWhile } from 'rxjs';
import { ICompany } from 'src/app/core/interfaces/company';
import { selectCompanies } from 'src/app/core/store/company/company.selectors';
import { IAppState } from 'src/app/core/store/core.state';
import { selectCountries } from 'src/app/core/store/master-data/master-data.selectors';
import { RegisterValidators } from 'src/app/shared/validators/register-validators';
import { isFreeEmailDomain } from 'src/data/free-email-domains.constants';
import { environment } from 'src/environments/environment';
import { MessageConstants, pageTypeConstants } from '../../constants/shared.constants';
import { ICountry } from '../../models/master-data.model';
import { ISignUpRequestPayload } from '../../models/signup-model';
import { UserService } from '../../services/user.service';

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

  signupForm = new FormGroup({
    company: new FormControl(''),
    country: new FormControl('', [Validators.required]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.pattern(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[a-zA-Z]).{8,}$/gm)]),
    confirmPassword: new FormControl('', [Validators.required]),
    firstName: new FormControl('', [Validators.required]),
    lastName: new FormControl('', [Validators.required]),
    terms: new FormControl(false)
  }, [RegisterValidators.match('password', 'confirmPassword')]);

  constructor(private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private store: Store<IAppState>,
    private toastService: MessageService) { }

  ngOnInit() {
    combineLatest([
      this.store.pipe(select(selectCountries), takeWhile(() => this.isAlive)),
      this.store.pipe(select(selectCompanies), takeWhile(() => this.isAlive))
    ]).subscribe((([countries, companies]) => {
      this.countries = countries ?? [];
      this.companies = companies.allCompanies;
    }));

    this.pageType = this.route.snapshot.params['type'];
    //this.route.snapshot.parent?.routeConfig?.path;
    if (this.pageType === pageTypeConstants.company) {
      this.signupForm.get('company')?.setValidators(Validators.required);
    }
  }

  handleAutoCompleteChange(event: any) {
    console.log(event);
  }

  signUp(): void {
    console.log('Signup', this.signupForm.value);
    
    if (this.signupForm.valid) {
      const pass = this.signupForm.value.password ?? '';
      const passHash = this.userService.encrypt(pass);
      const countryId = this.signupForm.value.country?.toString() ?? '';
      const userType = this.userService.getUserType(this.pageType ?? '');
      const company = this.signupForm.value.company as any;

      const signUpPayload: ISignUpRequestPayload = {
        email: this.signupForm.value.email ?? '',
        userType,
        password: passHash,
        countryID: parseInt(countryId) ?? 0,
        companyName: this.signupForm.value.company ?? '',
        firstName: this.signupForm.value.firstName ?? '',
        lastName: this.signupForm.value.lastName ?? '',
      };

      this.userService.signUp(signUpPayload).subscribe({
        next: (response) => {
          if (response?.status === MessageConstants.success) {
            this.toastService.add({
              severity: 'success',
              summary: 'User Registration',
              detail: response?.message,
              life: 3000
            });
            this.router.navigate(['verify-email']);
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

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  validate(event: any) {
    this.invalidEmailError = isFreeEmailDomain(event?.target.value);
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
}
