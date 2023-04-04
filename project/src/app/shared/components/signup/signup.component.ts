import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { combineLatest, takeWhile } from 'rxjs';
import { ICompany } from 'src/app/core/interfaces/company';
import { selectCompanies } from 'src/app/core/store/company/company.selectors';
import { IAppState } from 'src/app/core/store/core.state';
import { selectCountries } from 'src/app/core/store/master-data/master-data.selectors';
import { isFreeEmailDomain } from 'src/data/free-email-domains.constants';
import { environment } from 'src/environments/environment';
import { MessageConstants, pageTypeConstants } from '../../constants/shared.constants';
import { ICountry } from '../../models/master-data.model';
import { ISignUpFormGroup } from '../../models/signup-model';
import { CommonService } from '../../services/common.service';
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

  signupForm!: FormGroup<ISignUpFormGroup>; 

  constructor(private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private store: Store<IAppState>,
    private toastService: MessageService,
    private commonService: CommonService) { }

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
    if (this.pageType === pageTypeConstants.company) {
      this.signupForm.controls.companyName.setValidators(Validators.required);
    }
  }

  signUp(): void {
    console.log('Signup', this.signupForm.value);
    
    if (this.signupForm.valid) {
      this.userService.signUp(this.signupForm).subscribe({
        next: (response) => {
          if (response?.status === MessageConstants.success) {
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
}
