import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { RegisterValidators } from 'src/app/shared/validators/register-validators';

@Component({
  selector: 'hb-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss']
})
export class SignupComponent {
  terms: boolean = false;

  signupForm = new FormGroup({
    companyName: new FormControl('', [ Validators.required ]),
    country: new FormControl('', [ Validators.required ]),
    businessEmail: new FormControl('', [ Validators.required, Validators.email ]),
    password: new FormControl('', [ Validators.required, Validators.pattern(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[a-zA-Z]).{8,}$/gm) ]),
    confirmPassword: new FormControl('', [ Validators.required ]),
    firstName: new FormControl('', [ Validators.required ]),
    lastName: new FormControl('', [ Validators.required ]),
    terms: new FormControl(false)
  }, [RegisterValidators.match('password', 'confirmPassword')]);

  constructor(private router: Router) {}

  signUp() {
    console.log('Signup', this.signupForm.value);
    if (this.signupForm.valid) {
      this.router.navigate(['verify-email']);
    }
  }

  showResponse(event: any) {}
}
