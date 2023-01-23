import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { RegisterValidators } from 'src/app/shared/validators/register-validators';
import { environment } from 'src/environments/environment';
import { MessageConstants, userRoleConstants } from '../../constants/shared.constants';
import { ISignUpRequestPayload } from '../../models/signup-model';
import { CountriesService } from '../../services/countries.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'hb-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss']
})
export class SignupComponent implements OnInit {
  terms: boolean = false;
  showPassword: boolean = true;
  showConfirmPassword: boolean = true;
  countries: any[] = [];
  pageType?: string = '';
  siteKey = environment.catpchaSiteKey;
  captchaChecked = false;

  signupForm = new FormGroup({
    companyName: new FormControl('', [Validators.required]),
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
    private countryService: CountriesService,
    private userService: UserService,
    private toastService: MessageService) { }

  ngOnInit() {
    this.pageType = this.route.snapshot.parent?.routeConfig?.path;
    this.countryService.getCountries().subscribe(countries => this.countries = countries);
  }

  signUp() {
    console.log('Signup', this.signupForm.value);
    if (this.signupForm.valid) {
      const pass = this.signupForm.get('password')?.value ?? '';
      const passHash = this.userService.encrypt(pass);

      const signUpPayload: ISignUpRequestPayload = {
        email: this.signupForm.get('email')?.value ?? '',
        userType: userRoleConstants.companyAdmin,
        password: passHash
      };

      this.userService.signUp(signUpPayload).subscribe({
        next: (response) => {
          if (response?.status === MessageConstants.success) {
            this.toastService.add({
              severity: 'success',
              summary: 'User Registration',
              detail: response?.message
            });
            this.router.navigate(['verify-email']);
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
}
