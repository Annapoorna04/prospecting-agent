import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { RegisterValidators } from 'src/app/shared/validators/register-validators';
import { environment } from 'src/environments/environment';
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

  signupForm = new FormGroup({
    companyName: new FormControl('', [ Validators.required ]),
    country: new FormControl('', [ Validators.required ]),
    email: new FormControl('', [ Validators.required, Validators.email ]),
    password: new FormControl('', [ Validators.required, Validators.pattern(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[a-zA-Z]).{8,}$/gm) ]),
    confirmPassword: new FormControl('', [ Validators.required ]),
    firstName: new FormControl('', [ Validators.required ]),
    lastName: new FormControl('', [ Validators.required ]),
    terms: new FormControl(false)
  }, [RegisterValidators.match('password', 'confirmPassword')]);

  constructor(private router: Router,
    private route: ActivatedRoute, 
    private countryService: CountriesService,
    private userService: UserService) {}

  ngOnInit() {
    this.pageType = this.route.snapshot.parent?.routeConfig?.path;
    this.countryService.getCountries().subscribe(countries => this.countries = countries);
  }

  signUp() {
    console.log('Signup', this.signupForm.value);
    if (this.signupForm.valid) {
      const pass = this.signupForm.get('password')?.value ?? '';
      const passHash = this.userService.encryptText(pass);
      this.userService.signUp({
        email: this.signupForm.get('email')?.value,
        userType: 'COMPANY_ADMIN',
        phoneNumber: '123456789',
        password: passHash
      }).subscribe(response => {
        if (response) {
          this.router.navigate(['verify-email']);          
        } else {
          this.router.navigate(['/page-not-found']);
        }
      })
    }
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }
  showResponse(event: any) {
    console.log('event');
  }
}
